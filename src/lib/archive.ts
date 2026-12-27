import { z } from 'zod';
import {
  FeatModifierJson,
  isVersionDataRegistered,
  registerVersionData,
} from './db';

// A checkout works without configuration by reading the archive repository on
// GitHub, which is not a host to serve readers from. WORKERS_CI is set by
// Workers Builds only, so it is undefined in the browser and does not throw there.
if (
  !process.env.NEXT_PUBLIC_ARCHIVE_BASE_URL &&
  process.env.WORKERS_CI === '1'
) {
  throw new Error('NEXT_PUBLIC_ARCHIVE_BASE_URL is required in Workers Builds');
}

export const ARCHIVE_BASE_URL =
  process.env.NEXT_PUBLIC_ARCHIVE_BASE_URL ??
  'https://raw.githubusercontent.com/pocke/elin-chara-viewer-data/main';

// The tables the viewer reads. Versions archived before the exporter dumped
// every table have exactly these five.
export const REQUIRED_TABLES = [
  'charas',
  'elements',
  'races',
  'jobs',
  'tactics',
] as const;

// `path` is relative to the version's csv directory, without the extension.
// extra/ holds what the exporter builds itself instead of dumping a source sheet.
export const OPTIONAL_TABLES = [
  { name: 'zoneCharas', path: 'extra/zoneCharas' },
  { name: 'zones', path: 'zones' },
] as const;

export type OptionalTable = (typeof OPTIONAL_TABLES)[number];

// Read when the archived version has both: the initial placement section needs
// the pair, and versions archived before the exporter wrote them have neither.
export const optionalTablesOf = ({
  tables,
  extraTables,
}: {
  tables: readonly string[];
  extraTables: readonly string[];
}): OptionalTable[] => {
  const paths = [...tables, ...extraTables.map((table) => `extra/${table}`)];
  return OPTIONAL_TABLES.every(({ path }) => paths.includes(path))
    ? [...OPTIONAL_TABLES]
    : [];
};

// Also used as a DuckDB table name on the sources page.
const TableNameSchema = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/);

export const ArchivedVersionSchema = z.object({
  version: z.string(),
  // Also used as a path segment against the archive host.
  slug: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9.-]*$/),
  channel: z.enum(['stable', 'nightly']),
  releaseDate: z.string(),
  tables: z.array(TableNameSchema),
  extraTables: z.array(TableNameSchema).default([]),
  contentHash: z.string(),
  featModifier: z.boolean().default(false),
});

export type ArchivedVersion = z.infer<typeof ArchivedVersionSchema>;

export const ArchivedIdsSchema = z.object({
  charas: z.array(z.string()),
  elements: z.array(z.string()),
});

export type ArchivedIds = z.infer<typeof ArchivedIdsSchema>;

export const archiveVersionUrl = (slug: string): string =>
  `${ARCHIVE_BASE_URL}/v/${encodeURIComponent(slug)}`;

// `path` is a table name, or "extra/" followed by one.
export const archiveCsvUrl = (slug: string, path: string): string =>
  `${archiveVersionUrl(slug)}/csv/${path.split('/').map(encodeURIComponent).join('/')}.csv`;

const archiveFeatModifierUrl = (slug: string): string =>
  `${archiveVersionUrl(slug)}/featModifier.json`;

export const FeatModifierFileSchema = z.object({
  source: z.string().nullish(),
  modifiers: z.record(z.string(), z.record(z.string(), z.number())),
});

const fetchText = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }
  return response.text();
};

export const archiveIndex = async (): Promise<ArchivedVersion[]> => {
  const text = await fetchText(`${ARCHIVE_BASE_URL}/index.json`);
  const entries: unknown[] = JSON.parse(text);

  // One malformed entry must not hide every other version, so entries are
  // validated one by one instead of as an array.
  return entries.flatMap((entry) => {
    const parsed = ArchivedVersionSchema.safeParse(entry);
    if (!parsed.success) {
      console.error('Skipping a malformed archive entry:', parsed.error.issues);
      return [];
    }
    return [parsed.data];
  });
};

export const archivedVersionBySlug = async (
  slug: string
): Promise<ArchivedVersion | undefined> =>
  (await archiveIndex()).find((entry) => entry.slug === slug);

const inFlight = new Map<string, Promise<void>>();

export const loadArchivedVersion = (
  slug: string,
  hasFeatModifier: boolean,
  optionalTables: readonly OptionalTable[]
): Promise<void> => {
  if (isVersionDataRegistered(slug)) {
    return Promise.resolve();
  }

  const running = inFlight.get(slug);
  if (running) {
    return running;
  }

  const load = fetchArchivedVersion(
    slug,
    hasFeatModifier,
    optionalTables
  ).finally(() => {
    inFlight.delete(slug);
  });
  inFlight.set(slug, load);
  return load;
};

const fetchArchivedVersion = async (
  slug: string,
  hasFeatModifier: boolean,
  optionalTables: readonly OptionalTable[]
): Promise<void> => {
  const [csvContents, optionalContents, featModifier] = await Promise.all([
    Promise.all(
      REQUIRED_TABLES.map((table) => fetchText(archiveCsvUrl(slug, table)))
    ),
    fetchOptionalTables(slug, optionalTables),
    hasFeatModifier
      ? fetchText(archiveFeatModifierUrl(slug)).then(
          (text) =>
            FeatModifierFileSchema.parse(JSON.parse(text))
              .modifiers as FeatModifierJson
        )
      : Promise.resolve({}),
  ]);

  registerVersionData(
    slug,
    {
      ...Object.fromEntries(
        REQUIRED_TABLES.map((table, index) => [table, csvContents[index]])
      ),
      ...optionalContents,
    },
    featModifier
  );
};

// A failed fetch drops all of the optional tables instead of failing the whole
// version: they only add a section to the chara page.
const fetchOptionalTables = async (
  slug: string,
  tables: readonly OptionalTable[]
): Promise<Record<string, string>> => {
  try {
    const contents = await Promise.all(
      tables.map(({ path }) => fetchText(archiveCsvUrl(slug, path)))
    );
    return Object.fromEntries(
      tables.map(({ name }, index) => [name, contents[index]])
    );
  } catch (error) {
    console.error(error);
    return {};
  }
};
