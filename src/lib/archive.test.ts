import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  ArchivedVersionSchema,
  loadArchivedVersion,
  optionalTablesOf,
} from './archive';
import { all } from './db';

const entry = {
  version: 'EA 1.1',
  slug: 'EA-1.1',
  channel: 'stable',
  releaseDate: '2026-01-01',
  tables: ['charas', 'zones'],
  contentHash: 'hash',
};

describe('ArchivedVersionSchema', () => {
  it('reads an entry without extraTables as having none', () => {
    expect(ArchivedVersionSchema.parse(entry).extraTables).toEqual([]);
  });

  it('rejects an extra table name that cannot be a DuckDB table name', () => {
    const parsed = ArchivedVersionSchema.safeParse({
      ...entry,
      extraTables: ['../zoneCharas'],
    });

    expect(parsed.success).toBe(false);
  });
});

describe('optionalTablesOf', () => {
  it('returns both tables when the version has both', () => {
    expect(
      optionalTablesOf({
        tables: ['charas', 'zones'],
        extraTables: ['zoneCharas'],
      })
    ).toEqual([
      { name: 'zoneCharas', path: 'extra/zoneCharas' },
      { name: 'zones', path: 'zones' },
    ]);
  });

  it('returns nothing when either table is missing', () => {
    expect(
      optionalTablesOf({ tables: ['charas', 'zones'], extraTables: [] })
    ).toEqual([]);
    expect(
      optionalTablesOf({ tables: ['charas'], extraTables: ['zoneCharas'] })
    ).toEqual([]);
  });

  it('does not take zoneCharas from the source tables', () => {
    expect(
      optionalTablesOf({ tables: ['zones', 'zoneCharas'], extraTables: [] })
    ).toEqual([]);
  });
});

describe('loadArchivedVersion', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches zoneCharas from extra/ and registers it under its table name', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      urls.push(url);
      return new Response(`url\n${url}\n`);
    });

    await loadArchivedVersion(
      'test-archive',
      false,
      optionalTablesOf({ tables: ['zones'], extraTables: ['zoneCharas'] })
    );

    expect(urls).toContainEqual(
      expect.stringMatching(/\/v\/test-archive\/csv\/extra\/zoneCharas\.csv$/)
    );
    expect(urls).toContainEqual(
      expect.stringMatching(/\/v\/test-archive\/csv\/zones\.csv$/)
    );
    const rows = all(
      'test-archive',
      'zoneCharas',
      z.object({ url: z.string() })
    );
    expect(rows[0].url).toContain('/csv/extra/zoneCharas.csv');
  });
});
