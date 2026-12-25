import { archiveCsvUrl } from './archive';
import {
  addVersionTables,
  GameVersion,
  hasTable,
  onVersionForgotten,
} from './db';

export const THING_TABLES = [
  'things',
  'categories',
  'materials',
  'langGeneral',
  'recipes',
];

// Some archived versions lack some of these, decos most often.
export const TILE_TABLES = ['blocks', 'floors', 'decos', 'objs'];

const loadedVersions = new Set<GameVersion>();
onVersionForgotten((version) => loadedVersions.delete(version));

// Current versions are copied to public/csv by script/copy-csv.cjs.
const csvUrl = (version: GameVersion, table: string): string => {
  const folder =
    version === 'EA'
      ? process.env.ELIN_EA_VERSION
      : version === 'Nightly'
        ? process.env.ELIN_NIGHTLY_VERSION
        : undefined;
  return folder
    ? `/csv/${encodeURIComponent(folder)}/${table}.csv`
    : archiveCsvUrl(version, table);
};

const fetchText = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }
  return response.text();
};

export const thingTablesLoaded = (version: GameVersion): boolean =>
  loadedVersions.has(version);

const fetchTables = async (
  version: GameVersion,
  tables: string[]
): Promise<Record<string, string>> =>
  Object.fromEntries(
    await Promise.all(
      tables.map(async (table) => [
        table,
        await fetchText(csvUrl(version, table)),
      ])
    )
  );

const inFlight = new Map<GameVersion, Promise<void>>();

/**
 * Fetches the tables of the thing pages. They are left out of the bundle:
 * adding them to every page's JavaScript would cost over 1MB.
 * versionTables are the tables that an archived version has; a current version
 * has all of them.
 */
export const loadThingTables = (
  version: GameVersion,
  versionTables?: readonly string[]
): Promise<void> => {
  if (thingTablesLoaded(version)) {
    return Promise.resolve();
  }

  const running = inFlight.get(version);
  if (running) {
    return running;
  }

  const tables = [
    ...THING_TABLES,
    ...TILE_TABLES.filter(
      (table) => !versionTables || versionTables.includes(table)
    ),
  ];
  const load = fetchTables(
    version,
    tables.filter((table) => !hasTable(version, table))
  )
    .then((contents) => {
      addVersionTables(version, contents);
      loadedVersions.add(version);
    })
    .finally(() => {
      inFlight.delete(version);
    });
  inFlight.set(version, load);
  return load;
};
