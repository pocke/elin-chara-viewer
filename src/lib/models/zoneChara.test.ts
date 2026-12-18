import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from '../db';
import { resources } from '../i18n-resources';
import { toCsv } from '../testing/csv';
import { zoneFloorLabel, zonePlacements, zonePlacementName } from './zoneChara';

const VERSION = 'test-zone-chara';
const NO_TABLE_VERSION = 'test-zone-chara-none';
const NO_ZONES_VERSION = 'test-zone-chara-nozones';

const ZONE_COLUMNS = ['id', 'name_JP', 'name', 'tag'] as const;
const PLACEMENT_COLUMNS = ['zone', 'lv', 'file', 'festival', 'chara', 'x', 'z'];

const place = (
  zone: string,
  lv: string,
  festival: string,
  chara: string
): Record<string, string> => ({ zone, lv, festival, chara, file: zone });

beforeAll(() => {
  registerVersionData(
    VERSION,
    {
      zones: toCsv(ZONE_COLUMNS, [
        { id: 'kapul', name_JP: 'カプール', name: 'Kapul' },
        { id: 'derphy', name_JP: 'ダルフィ', name: 'Derphy' },
        { id: 'startVillage', name_JP: '開始村', name: 'Start', tag: 'debug' },
        {
          id: 'mixed',
          name_JP: '混在',
          name: 'Mixed',
          tag: 'town,debug',
        },
        { id: 'testroom', name_JP: 'テスト', name: 'Test Room' },
        { id: 'church', name_JP: '教会', name: 'Church', tag: 'x' },
      ]),
      zoneCharas: toCsv(PLACEMENT_COLUMNS, [
        place('derphy', '0', '0', 'bartender'),
        place('derphy', '0', '0', 'bartender'),
        place('derphy', '0', '0', 'bartender'),
        place('derphy', '0', '0', 'other'),
        place('kapul', '1', '0', 'bartender'),
        place('kapul', '-1', '0', 'bartender'),
        place('kapul', '0', '1', 'bartender'),
        place('kapul', '0', '1', 'bartender'),
        place('kapul', '0', '0', 'bartender'),
        place('startVillage', '0', '0', 'bartender'),
        place('mixed', '0', '0', 'bartender'),
        place('testroom', '0', '0', 'bartender'),
        place('church', '0', '0', 'bartender'),
        place('unknownzone', '0', '0', 'bartender'),
        place('testroom', '0', '0', 'debugonly'),
        place('startVillage', '0', '0', 'debugonly'),
      ]),
    },
    {}
  );
  registerVersionData(NO_TABLE_VERSION, { zones: toCsv(ZONE_COLUMNS, []) }, {});
  registerVersionData(
    NO_ZONES_VERSION,
    {
      zoneCharas: toCsv(PLACEMENT_COLUMNS, [
        place('kapul', '0', '0', 'bartender'),
      ]),
    },
    {}
  );
});

const placementsOf = (baseId: string) => {
  const placements = zonePlacements(VERSION, baseId);
  if (placements === null) {
    throw new Error(`${VERSION} has no zone tables`);
  }
  return placements;
};

describe('zonePlacements', () => {
  it('orders groups by zones.csv row order, then floor, then festival', () => {
    expect(
      placementsOf('bartender').map((p) => [
        p.zoneId,
        p.lv,
        p.festival,
        p.count,
      ])
    ).toEqual([
      ['kapul', -1, false, 1],
      ['kapul', 0, false, 1],
      ['kapul', 0, true, 2],
      ['kapul', 1, false, 1],
      ['derphy', 0, false, 3],
      ['church', 0, false, 1],
    ]);
  });

  it('counts only the requested chara', () => {
    const placements = placementsOf('other');
    expect(placements).toHaveLength(1);
    expect(placements[0].count).toBe(1);
  });

  it('excludes debug-tagged zones and testroom zones', () => {
    const ids = placementsOf('bartender').map((p) => p.zoneId);
    expect(ids).not.toContain('startVillage');
    expect(ids).not.toContain('mixed');
    expect(ids).not.toContain('testroom');
  });

  it('skips rows whose zone is not in zones.csv', () => {
    const ids = placementsOf('bartender').map((p) => p.zoneId);
    expect(ids).not.toContain('unknownzone');
  });

  it('returns an empty list for a chara without placements', () => {
    expect(zonePlacements(VERSION, 'nobody')).toEqual([]);
  });

  it('returns an empty list for a chara placed only in debug zones', () => {
    expect(zonePlacements(VERSION, 'debugonly')).toEqual([]);
  });

  it('returns null when the version has no zoneCharas table', () => {
    expect(zonePlacements(NO_TABLE_VERSION, 'bartender')).toBeNull();
  });

  it('returns null when the version has no zones table', () => {
    expect(zonePlacements(NO_ZONES_VERSION, 'bartender')).toBeNull();
  });

  it('picks the name by locale', () => {
    const [placement] = placementsOf('other');
    expect(zonePlacementName(placement, 'ja')).toBe('ダルフィ');
    expect(zonePlacementName(placement, 'en')).toBe('Derphy');
  });
});

describe('floor label', () => {
  it.each([
    [-2, '地下2階', 'B2F'],
    [-1, '地下1階', 'B1F'],
    [1, '2階', '2F'],
    [3, '4階', '4F'],
  ])('lv %i', (lv, ja, en) => {
    expect(zoneFloorLabel(resources.ja.common, lv)).toBe(ja);
    expect(zoneFloorLabel(resources.en.common, lv)).toBe(en);
  });
});
