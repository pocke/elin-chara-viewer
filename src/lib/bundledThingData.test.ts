import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { THING_TABLES, TILE_TABLES, ZONE_THING_TABLES } from './thingTables';

// bundledThingData.ts cannot be imported in a test, so its source is read.
const source = readFileSync(
  new URL('bundledThingData.ts', import.meta.url),
  'utf8'
);

// The tables that are registered under the name of the file they are from.
const tablesOf = (prefix: string): string[] => {
  const imports = new Map(
    [
      ...source.matchAll(
        new RegExp(`^import (${prefix}\\w+) from '.+/(\\w+)\\.csv';$`, 'gm')
      ),
    ].map(([, variable, table]) => [variable, table])
  );
  return [...source.matchAll(/^ {2}(\w+): (\w+),$/gm)]
    .filter(([, key, variable]) => imports.get(variable) === key)
    .map(([, key]) => key);
};

describe('the tables that the list pages are built with', () => {
  it.each(['ea', 'nightly'])(
    'are all those that the thing pages fetch, for %s',
    (prefix) => {
      expect(tablesOf(prefix)).toEqual(
        expect.arrayContaining([
          ...THING_TABLES,
          ...TILE_TABLES,
          ...ZONE_THING_TABLES.map(({ name }) => name),
        ])
      );
    }
  );
});
