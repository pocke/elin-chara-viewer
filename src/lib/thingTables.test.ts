import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { hasTable, registerVersionData } from './db';
import {
  hasZoneThingTables,
  loadThingTables,
  loadZoneThingTables,
  thingTablesLoaded,
} from './thingTables';

const VERSION = 'test-thing-tables';
const FAILED_VERSION = 'test-thing-tables-failed';

const stubFetch = (failing: string[]) => {
  const fetch = vi.fn(async (url: string) => {
    const table = url.split('/').pop()!.replace('.csv', '');
    return failing.includes(table)
      ? new Response('', { status: 503 })
      : new Response('"id"\n"1"');
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

const fetchedTables = (fetch: ReturnType<typeof stubFetch>) =>
  fetch.mock.calls.map(([url]) => url.split('/').pop()!.replace('.csv', ''));

beforeAll(() => {
  registerVersionData(VERSION, {}, {});
  registerVersionData(FAILED_VERSION, {}, {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadThingTables', () => {
  it('leaves out the tile tables that the version does not have', async () => {
    const fetch = stubFetch([]);

    expect(thingTablesLoaded(VERSION)).toBe(false);
    await loadThingTables(VERSION, ['things', 'blocks', 'decos']);

    expect(thingTablesLoaded(VERSION)).toBe(true);
    expect(fetchedTables(fetch)).toEqual(
      expect.arrayContaining(['things', 'recipes', 'blocks', 'decos'])
    );
    expect(fetchedTables(fetch)).not.toContain('floors');
    expect(fetchedTables(fetch)).not.toContain('objs');

    fetch.mockClear();
    await loadThingTables(VERSION);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('fails when a tile table of the version cannot be fetched, and tries again', async () => {
    stubFetch(['floors']);

    await expect(loadThingTables(FAILED_VERSION)).rejects.toThrow('floors');
    expect(thingTablesLoaded(FAILED_VERSION)).toBe(false);

    stubFetch([]);
    await loadThingTables(FAILED_VERSION);
    expect(hasTable(FAILED_VERSION, 'floors')).toBe(true);
  });
});

describe('hasZoneThingTables', () => {
  it('is true for a current version, which has no index entry', () => {
    expect(hasZoneThingTables()).toBe(true);
  });

  it.each([
    [true, { tables: ['zones'], extraTables: ['zoneThings'] }],
    [false, { tables: ['zones'], extraTables: ['zoneCharas'] }],
    [false, { tables: ['things'], extraTables: ['zoneThings'] }],
  ])('is %s for the index entry %o', (expected, archived) => {
    expect(hasZoneThingTables(archived)).toBe(expected);
  });
});

describe('loadZoneThingTables', () => {
  const ZONE_VERSION = 'test-zone-thing-tables';
  const entry = { tables: ['zones'], extraTables: ['zoneThings'] };
  const urlsOf = (fetch: ReturnType<typeof stubFetch>) =>
    fetch.mock.calls.map(([url]) => url);

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('fetches zoneThings from extra/ and zones, once', async () => {
    vi.stubEnv('ELIN_EA_VERSION', 'EA 1');
    registerVersionData('EA', {}, {});
    const fetch = stubFetch([]);

    await Promise.all([loadZoneThingTables('EA'), loadZoneThingTables('EA')]);
    await loadZoneThingTables('EA');

    expect(urlsOf(fetch)).toEqual([
      '/csv/EA%201/extra/zoneThings.csv',
      '/csv/EA%201/zones.csv',
    ]);
    expect(hasTable('EA', 'zoneThings')).toBe(true);
    expect(hasTable('EA', 'zones')).toBe(true);
  });

  it('leaves out a table that is registered already', async () => {
    registerVersionData(ZONE_VERSION, { zones: '"id"\n"1"' }, {});
    const fetch = stubFetch([]);

    await loadZoneThingTables(ZONE_VERSION, entry);

    expect(urlsOf(fetch)).toEqual([
      expect.stringContaining(`/v/${ZONE_VERSION}/csv/extra/zoneThings.csv`),
    ]);
  });

  it('tries again after a failure, and after the version is registered anew', async () => {
    registerVersionData(ZONE_VERSION, {}, {});
    stubFetch(['zoneThings']);
    await expect(loadZoneThingTables(ZONE_VERSION, entry)).rejects.toThrow(
      'zoneThings'
    );
    expect(hasTable(ZONE_VERSION, 'zones')).toBe(false);

    stubFetch([]);
    await loadZoneThingTables(ZONE_VERSION, entry);
    expect(hasTable(ZONE_VERSION, 'zoneThings')).toBe(true);

    registerVersionData(ZONE_VERSION, {}, {});
    const fetch = stubFetch([]);
    await loadZoneThingTables(ZONE_VERSION, entry);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['zoneThings', { tables: ['zones'], extraTables: ['zoneCharas'] }],
    ['zones', { tables: [], extraTables: ['zoneThings'] }],
  ])('fetches nothing for a version without %s', async (_, lacking) => {
    registerVersionData(ZONE_VERSION, {}, {});
    const fetch = stubFetch([]);

    await loadZoneThingTables(ZONE_VERSION, lacking);

    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects when the version is gone by the time of the response', async () => {
    stubFetch([]);

    await expect(
      loadZoneThingTables('test-zone-thing-gone', entry)
    ).rejects.toThrow('not found');
  });
});
