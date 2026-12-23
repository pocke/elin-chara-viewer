import { archiveCsvUrl } from './archive';
import { addVersionTables, GameVersion, hasTable } from './db';

const THING_TABLES = [
  'things',
  'categories',
  'materials',
  'langGeneral',
  'recipes',
];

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
  THING_TABLES.every((table) => hasTable(version, table));

const inFlight = new Map<GameVersion, Promise<void>>();

/**
 * Fetches the tables of the thing pages. They are left out of the bundle:
 * adding them to every page's JavaScript would cost over 1MB.
 */
export const loadThingTables = (version: GameVersion): Promise<void> => {
  const missing = THING_TABLES.filter((table) => !hasTable(version, table));
  if (missing.length === 0) {
    return Promise.resolve();
  }

  const running = inFlight.get(version);
  if (running) {
    return running;
  }

  const load = Promise.all(
    missing.map((table) => fetchText(csvUrl(version, table)))
  )
    .then((contents) => {
      addVersionTables(
        version,
        Object.fromEntries(missing.map((table, i) => [table, contents[i]]))
      );
    })
    .finally(() => {
      inFlight.delete(version);
    });
  inFlight.set(version, load);
  return load;
};
