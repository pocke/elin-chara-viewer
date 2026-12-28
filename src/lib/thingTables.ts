import { ArchivedVersion, archiveCsvUrl } from './archive';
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
// path is a table name, or "extra/" followed by one.
const csvUrl = (version: GameVersion, path: string): string => {
  const folder =
    version === 'EA'
      ? process.env.ELIN_EA_VERSION
      : version === 'Nightly'
        ? process.env.ELIN_NIGHTLY_VERSION
        : undefined;
  return folder
    ? `/csv/${encodeURIComponent(folder)}/${path}.csv`
    : archiveCsvUrl(version, path);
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

export const ZONE_THING_TABLES = [
  { name: 'zoneThings', path: 'extra/zoneThings' },
  { name: 'zones', path: 'zones' },
];

export type ArchivedTables = Pick<ArchivedVersion, 'tables' | 'extraTables'>;

/**
 * archived is the index entry of an archived version, which may lack the
 * tables; a current version has them.
 */
export const hasZoneThingTables = (archived?: ArchivedTables): boolean =>
  !archived ||
  (archived.extraTables.includes('zoneThings') &&
    archived.tables.includes('zones'));

const zoneThingsInFlight = new Map<GameVersion, Promise<void>>();

/**
 * Fetches the tables of the initial placement of the things. They are left out
 * of loadThingTables, as the detail page shows the rest without waiting for
 * them and a failure there fails the whole page.
 */
export const loadZoneThingTables = (
  version: GameVersion,
  archived?: ArchivedTables
): Promise<void> => {
  if (!hasZoneThingTables(archived)) {
    return Promise.resolve();
  }

  const running = zoneThingsInFlight.get(version);
  if (running) {
    return running;
  }

  const missing = ZONE_THING_TABLES.filter(
    ({ name }) => !hasTable(version, name)
  );
  if (missing.length === 0) {
    return Promise.resolve();
  }

  const load = Promise.all(
    missing.map(async ({ name, path }) => [
      name,
      await fetchText(csvUrl(version, path)),
    ])
  )
    .then((contents) => {
      addVersionTables(version, Object.fromEntries(contents));
    })
    .finally(() => {
      zoneThingsInFlight.delete(version);
    });
  zoneThingsInFlight.set(version, load);
  return load;
};
