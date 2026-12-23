import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { hasTable, registerVersionData } from './db';
import { loadThingTables, thingTablesLoaded } from './thingTables';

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
