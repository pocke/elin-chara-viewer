import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from '../db';
import { toCsv } from '../testing/csv';
import { tileById, tileName } from './tile';

const VERSION = 'test-tile-name';

beforeAll(() => {
  const things = toCsv(
    ['id', 'trait'],
    [{ id: 'factory_platform', trait: 'Workbench' }, { id: 'log' }]
  );
  const floors = toCsv(
    ['id', 'name_JP', 'factory'],
    [{ id: '6', name_JP: '石の床', factory: 'factory_floor' }]
  );
  const langGeneral = toCsv(['id', 'text_JP', 'text'], []);
  registerVersionData(
    VERSION,
    { things, floors, langGeneral, categories: toCsv(['id'], []) },
    {}
  );
});

describe('tileName of a platform', () => {
  it('is the name of the floor when the version has no text for platforms', () => {
    expect(tileName(VERSION, tileById(VERSION, 'f6-b')!, 'ja')).toBe('石の床');
  });
});
