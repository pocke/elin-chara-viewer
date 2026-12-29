import { beforeAll, describe, expect, it } from 'vitest';
import { addVersionTables, registerVersionData } from '../db';
import { resources } from '../i18n-resources';
import { toCsv } from '../testing/csv';
import { zonePlacementLabel } from './zoneChara';
import {
  hasThingPlacementSection,
  placedThingIds,
  thingPlacements,
} from './zoneThing';

const VERSION = 'test-zone-thing';
const NO_TABLE_VERSION = 'test-zone-thing-none';
const NO_ZONES_VERSION = 'test-zone-thing-nozones';

const ZONE_COLUMNS = ['id', 'name_JP', 'name', 'tag'] as const;
const THING_COLUMNS = ['id', 'chance', 'defMat', '_origin'] as const;
const PLACEMENT_COLUMNS = [
  'zone',
  'lv',
  'file',
  'festival',
  'thing',
  'material',
  'hidden',
  'count',
] as const;

interface Placed {
  zone?: string;
  lv?: string;
  festival?: string;
  material?: string;
  hidden?: string;
  count?: string;
}

const place = (thing: string, placed: Placed = {}) => ({
  zone: 'kapul',
  lv: '0',
  festival: '0',
  hidden: '0',
  count: '1',
  thing,
  ...placed,
});

const zones = toCsv(ZONE_COLUMNS, [
  { id: 'kapul', name_JP: 'カプール', name: 'Kapul' },
  { id: 'derphy', name_JP: 'ダルフィ', name: 'Derphy' },
  { id: 'startVillage', name_JP: '開始村', name: 'Start', tag: 'debug' },
  { id: 'testroom', name_JP: 'テスト', name: 'Test Room' },
]);
const things = toCsv(THING_COLUMNS, [
  { id: 'log' },
  { id: 'medal' },
  { id: 'rod', defMat: 'iron' },
  { id: 'awning ' },
  { id: 'chair' },
  { id: 'chair_skipped', chance: '0', _origin: 'chair' },
  { id: 'chair_wood', chance: '10', defMat: 'oak', _origin: 'chair' },
  { id: 'chair_iron', chance: '10', _origin: 'chair' },
  { id: 'pulpit' },
  { id: 'pulpit_unused', chance: '0', _origin: 'pulpit' },
  { id: 'block' },
  { id: 'sorted' },
  { id: 'debug_only' },
]);

beforeAll(() => {
  registerVersionData(
    VERSION,
    {
      zones,
      things,
      materials: toCsv(
        ['alias', 'name_JP', 'name'],
        [
          { alias: 'oak', name_JP: 'オーク', name: 'oak' },
          { alias: 'gold', name_JP: '金', name: 'gold' },
          { alias: 'iron', name_JP: '鉄', name: 'iron' },
        ]
      ),
      categories: toCsv(['id'], []),
      blocks: toCsv(
        ['id', 'idThing', 'factory', 'components'],
        [{ id: '1', idThing: 'block', factory: 'self', components: 'log' }]
      ),
      zoneThings: toCsv(PLACEMENT_COLUMNS, [
        place('medal', { count: '2' }),
        place('medal', { count: '3' }),
        place('medal', { hidden: '1' }),
        place('medal', { festival: '1' }),
        place('medal', { zone: 'startVillage' }),
        place('medal', { zone: 'testroom' }),
        place('medal', { zone: 'unknownzone' }),
        place('rod', { count: '2' }),
        place('rod', { material: 'iron', count: '3' }),
        place('rod', { material: 'gold' }),
        place('awning ', { count: '4' }),
        place('chair', { count: '2' }),
        place('chair', { material: 'oak' }),
        place('chair', { material: 'iron' }),
        place('chair_wood', { count: '4' }),
        place('pulpit'),
        place('block'),
        place('debug_only', { zone: 'startVillage' }),
        place('sorted', { zone: 'derphy' }),
        place('sorted', { lv: '1' }),
        place('sorted', { festival: '1' }),
        place('sorted', { material: 'mystery' }),
        place('sorted', { material: 'iron' }),
        place('sorted', { material: 'gold', hidden: '1' }),
        place('sorted', { material: 'gold' }),
        place('sorted', { material: 'oak' }),
        place('sorted', { hidden: '1' }),
        place('sorted'),
        place('sorted', { lv: '-1' }),
      ]),
    },
    {}
  );
  registerVersionData(NO_TABLE_VERSION, { zones, things }, {});
  registerVersionData(
    NO_ZONES_VERSION,
    { things, zoneThings: toCsv(PLACEMENT_COLUMNS, [place('medal')]) },
    {}
  );
});

const placementsOf = (id: string) => {
  const placements = thingPlacements(VERSION, id);
  if (placements === null) {
    throw new Error(`${id} has no placement section`);
  }
  return placements;
};

const summaryOf = (id: string) =>
  placementsOf(id).map((p) => [
    p.zoneId,
    p.lv,
    p.festival,
    p.material?.alias ?? '',
    p.hidden,
    p.count,
  ]);

const IDS_WITHOUT_SECTION = ['chair', 'pulpit', 'block', 'b1', 'nothing'];

describe('thingPlacements', () => {
  it('sums the counts, apart for hidden and festival ones, without debug zones', () => {
    expect(summaryOf('medal')).toEqual([
      ['kapul', 0, false, '', false, 5],
      ['kapul', 0, false, '', true, 1],
      ['kapul', 0, true, '', false, 1],
    ]);
  });

  it('counts the default material as the standard one, and others apart', () => {
    expect(summaryOf('rod')).toEqual([
      ['kapul', 0, false, '', false, 5],
      ['kapul', 0, false, 'gold', false, 1],
    ]);
  });

  it('matches an id that ends with a space', () => {
    expect(summaryOf('awning')).toEqual([['kapul', 0, false, '', false, 4]]);
  });

  it('counts a template as its first derived thing with a chance', () => {
    // The default material of chair_wood is oak.
    expect(summaryOf('chair_wood')).toEqual([
      ['kapul', 0, false, '', false, 7],
      ['kapul', 0, false, 'iron', false, 1],
    ]);
    expect(summaryOf('chair_skipped')).toEqual([]);
    expect(summaryOf('chair_iron')).toEqual([]);
  });

  it('drops a template without a derived thing with a chance', () => {
    expect(summaryOf('pulpit_unused')).toEqual([]);
  });

  it('orders by zone, floor, festival, material, then hidden', () => {
    expect(summaryOf('sorted').map((row) => row.slice(0, 5))).toEqual([
      ['kapul', -1, false, '', false],
      ['kapul', 0, false, '', false],
      ['kapul', 0, false, '', true],
      ['kapul', 0, false, 'oak', false],
      ['kapul', 0, false, 'gold', false],
      ['kapul', 0, false, 'gold', true],
      ['kapul', 0, false, 'iron', false],
      ['kapul', 0, false, 'mystery', false],
      ['kapul', 0, true, '', false],
      ['kapul', 1, false, '', false],
      ['derphy', 0, false, '', false],
    ]);
  });

  it('returns an empty list for a thing without placements', () => {
    expect(thingPlacements(VERSION, 'log')).toEqual([]);
  });

  it.each(IDS_WITHOUT_SECTION)(
    'returns null for %s, which has no section',
    (id) => {
      expect(thingPlacements(VERSION, id)).toBeNull();
    }
  );

  it('returns null when the version lacks a zone table', () => {
    expect(thingPlacements(NO_TABLE_VERSION, 'medal')).toBeNull();
    expect(thingPlacements(NO_ZONES_VERSION, 'medal')).toBeNull();
  });
});

describe('placedThingIds', () => {
  it('has exactly the ids that thingPlacements finds a placement for', () => {
    const placed = placedThingIds(VERSION)!;
    expect([...placed].sort()).toEqual([
      'awning',
      'chair_wood',
      'medal',
      'rod',
      'sorted',
    ]);
    for (const id of [
      ...IDS_WITHOUT_SECTION,
      ...placed,
      'log',
      'chair_skipped',
      'chair_iron',
      'pulpit_unused',
      'debug_only',
    ]) {
      expect([id, placed.has(id)]).toEqual([
        id,
        (thingPlacements(VERSION, id)?.length ?? 0) > 0,
      ]);
    }
  });

  it('returns null when the version lacks a zone table', () => {
    expect(placedThingIds(NO_TABLE_VERSION)).toBeNull();
    expect(placedThingIds(NO_ZONES_VERSION)).toBeNull();
  });

  // This adds a table to the version, so it has to come after the cases that
  // need it to be missing.
  it('reads the tables that are registered later', () => {
    addVersionTables(NO_ZONES_VERSION, { zones });
    expect(placedThingIds(NO_ZONES_VERSION)).toEqual(new Set(['medal']));
  });
});

describe('hasThingPlacementSection', () => {
  it.each(['medal', 'log', 'chair_wood'])('is true for %s', (id) => {
    expect(hasThingPlacementSection(VERSION, id)).toBe(true);
  });

  it.each(IDS_WITHOUT_SECTION)('is false for %s', (id) => {
    expect(hasThingPlacementSection(VERSION, id)).toBe(false);
  });

  it('does not need the zone tables', () => {
    expect(hasThingPlacementSection(NO_TABLE_VERSION, 'medal')).toBe(true);
  });
});

describe('zonePlacementLabel', () => {
  const placement = {
    zoneId: 'derphy',
    zoneName_JP: 'ダルフィ',
    zoneName: 'Derphy',
    lv: -1,
    festival: false,
    count: 2,
    material: { alias: 'gold', name_JP: '金', name: 'gold' },
    hidden: true,
  };
  const label = (locale: 'ja' | 'en', value = placement) =>
    zonePlacementLabel(value, locale, resources[locale].common);

  it('puts the floor, the material, the hidden mark and the count in order', () => {
    expect(label('ja')).toBe('ダルフィ 地下1階 [金] [隠し] ×2');
    expect(label('en')).toBe('Derphy B1F [gold] [Hidden] ×2');
  });

  it('puts the festival mark before the material', () => {
    expect(label('ja', { ...placement, festival: true })).toBe(
      'ダルフィ 地下1階 [祭り] [金] [隠し] ×2'
    );
  });

  it('leaves out what a plain placement does not have', () => {
    expect(
      zonePlacementLabel(
        { ...placement, lv: 0, count: 1, material: null, hidden: false },
        'en',
        resources.en.common
      )
    ).toBe('Derphy');
  });

  it('takes the material name by locale, or else the alias', () => {
    expect(thingPlacements(VERSION, 'rod')![1].material).toEqual({
      alias: 'gold',
      name_JP: '金',
      name: 'gold',
    });
    expect(
      placementsOf('sorted').find((p) => p.material?.alias === 'mystery')
        ?.material
    ).toEqual({ alias: 'mystery', name_JP: 'mystery', name: 'mystery' });
  });
});
