import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from './db';
import { formatWeight } from './models/thing';
import { toCsv } from './testing/csv';
import {
  createThingMatcher,
  emptyThingSearchState,
  thingGridRow,
} from './thingSearch';
import {
  thingCategoryNames,
  thingCategoryPageData,
  thingCategoryPageIds,
  thingCategoryTree,
  thingDetail,
  thingExtraOf,
  thingListData,
} from './thingPage';

const VERSION = 'test-tile';
const PARTIAL_VERSION = 'test-tile-partial';
const NO_TILES_VERSION = 'test-tile-none';

const THING_COLUMNS = [
  'id',
  'name_JP',
  'name',
  'category',
  'trait',
  'factory',
  'components',
  'LV',
  'weight',
  'value',
  'chance',
  'quality',
  'electricity',
  'tag',
  'sort',
  'note',
] as const;
const TILE_COLUMNS = [
  'id',
  'name_JP',
  'name',
  'idThing',
  'LV',
  'factory',
  'components',
  'defMat',
  'category',
  'tag',
  'detail_JP',
  'detail',
  'value',
  'chance',
  'sort',
  'onlyTile',
] as const;

const workshop = (id: string, name_JP: string) => ({
  id,
  name_JP,
  name: id,
  category: 'crafter',
  trait: 'Workbench',
});

const baseThing = (id: string, name_JP: string, name = id) => ({
  id,
  name_JP,
  name,
  category: 'base',
  weight: '100',
  value: '200',
  chance: '0',
  tag: 'noWish',
});

const thingRows = [
  { id: 'log', name_JP: '丸太', name: 'log', category: 'wood' },
  workshop('factory_block', 'ブロック工房'),
  workshop('factory_floor', '床工房'),
  workshop('factory_platform', 'プラットフォーム工房'),
  workshop('tool_carving', '彫刻道具'),
  baseThing('block', 'ブロック'),
  baseThing('wall', '壁'),
  baseThing('floor', '床'),
  baseThing('platform', '基礎'),
  baseThing('deco', '床装飾', 'floor decoration'),
  baseThing('obj', 'オブジェ', 'object'),
  {
    id: 'plank',
    name_JP: '板',
    name: 'plank',
    category: 'wood',
    factory: 'factory_floor',
    components: 'log',
    LV: '5',
    sort: '1',
  },
  // Takes the recipe id of a block.
  { id: 'b5', name_JP: '本物', name: 'genuine', category: 'wood' },
];
const TEMPLATE_IDS = ['block', 'wall', 'floor', 'platform', 'deco', 'obj'];
const things = toCsv(THING_COLUMNS, thingRows);
const categories = toCsv(
  ['id', 'name_JP', 'name', '_parent'],
  [
    { id: 'wood', name_JP: '木材', name: 'Wood' },
    { id: 'crafter', name_JP: '作業設備', name: 'Crafter' },
    { id: 'base', name_JP: '素体', name: 'Bases' },
    { id: 'block', name_JP: 'ブロック類', name: 'Blocks' },
    { id: 'wall', name_JP: '壁類', name: 'Walls', _parent: 'block' },
  ]
);
const materials = toCsv(
  ['alias', 'name_JP', 'name', 'hardness'],
  [{ alias: 'granite', name_JP: '花崗岩', name: 'granite', hardness: '30' }]
);
const langGeneral = toCsv(
  ['id', 'text_JP', 'text'],
  [{ id: 'recipeBridge', text_JP: '(プラットフォーム)', text: '(Platform)' }]
);
const elements = toCsv(['id', 'alias', 'name_JP', 'name'], []);

const craftedBy = (factory: string) => ({ factory, components: 'log' });

const blocks = toCsv(TILE_COLUMNS, [
  { id: '0', factory: 'x', components: '-' },
  {
    id: '1',
    name_JP: '土のブロック',
    name: 'soil block',
    idThing: 'block',
    LV: '10',
    ...craftedBy('factory_block'),
    defMat: 'granite',
    category: 'wall',
    detail_JP: '土だ。',
    detail: 'Soil.',
    value: '10',
    chance: '99',
    sort: 'first',
    onlyTile: '7',
  },
  {
    id: '2',
    name_JP: '石壁',
    name: 'stone wall',
    idThing: 'wall',
    LV: '1',
    ...craftedBy('tool_carving'),
    category: 'wall',
  },
  // The game takes one log for the components "-".
  {
    id: '3',
    name_JP: '足場',
    name: 'scaffold',
    idThing: 'block',
    LV: '15',
    factory: 'factory_block',
    components: '-',
  },
  { id: '4', name_JP: '屋根トップ', name: 'roof top', idThing: 'block' },
  {
    id: '5',
    name_JP: '偽物',
    name: 'fake',
    idThing: 'block',
    ...craftedBy('factory_block'),
  },
  {
    id: '6',
    name_JP: '無工房',
    name: 'nowhere',
    idThing: 'block',
    ...craftedBy('nowhere'),
  },
  {
    id: '7',
    name_JP: '特殊ブロック',
    name: 'special block',
    idThing: 'block',
    ...craftedBy('x'),
  },
]);
const floors = toCsv(TILE_COLUMNS, [
  {
    id: '6',
    name_JP: '石の床',
    name: 'stone floor',
    LV: '5',
    ...craftedBy('factory_floor'),
    defMat: 'granite',
  },
  {
    id: '7',
    name_JP: '橋なし床',
    name: 'no bridge floor',
    LV: '2',
    ...craftedBy('factory_floor'),
    tag: 'noBridge',
  },
  {
    id: '8',
    name_JP: '足場専用',
    name: 'platform only',
    LV: '5',
    ...craftedBy('factory_floor'),
    tag: 'wood,noFloor',
  },
  { id: '9', name_JP: '特殊床', name: 'special floor', ...craftedBy('x') },
  {
    id: '10',
    name_JP: '無工房の床',
    name: 'no factory floor',
    components: 'log',
  },
]);
const decos = toCsv(TILE_COLUMNS, [
  {
    id: '2',
    name_JP: '縁石',
    name: 'stone curb',
    LV: '5',
    ...craftedBy('factory_floor'),
  },
]);
const objs = toCsv(TILE_COLUMNS, [
  {
    id: '20',
    name_JP: '切り株',
    name: 'stump',
    LV: '5',
    ...craftedBy('factory_floor'),
  },
]);

beforeAll(() => {
  const base = { things, categories, materials, langGeneral, elements };
  registerVersionData(VERSION, { ...base, blocks, floors, decos, objs }, {});
  registerVersionData(NO_TILES_VERSION, base, {});
  // Only some of the tile tables, and no things that the tiles are made as.
  const facilitiesOnly = toCsv(
    THING_COLUMNS,
    thingRows.filter((row) => row.category !== 'base')
  );
  registerVersionData(
    PARTIAL_VERSION,
    { ...base, things: facilitiesOnly, blocks, decos },
    {}
  );
});

const detailOf = (id: string, locale = 'ja', version = VERSION) =>
  thingDetail(version, id, locale);

const namesOf = (recipes: { product: { name: string } | null }[]) =>
  recipes.map(({ product }) => product?.name);

const craftableNames = (facility: string, version = VERSION) =>
  namesOf(detailOf(facility, 'ja', version)!.craftables.crafting);

describe('the things that tiles are made as', () => {
  it('have a chip for a template, which the tiles do not take over', () => {
    for (const id of TEMPLATE_IDS) {
      expect(detailOf(id)!.chips).toEqual(['ひな形', '願い不可']);
    }
    expect(detailOf('b1')!.chips).toEqual(['願い不可']);
    expect(detailOf('block', 'ja', NO_TILES_VERSION)!.chips).toEqual([
      '願い不可',
    ]);
  });

  it('are linked from the tiles', () => {
    expect(detailOf('b1')!.info.template).toEqual({
      id: 'block',
      name: 'ブロック',
    });
    expect(detailOf('f6-b', 'en')!.info.template).toEqual({
      id: 'platform',
      name: 'platform',
    });
    expect(
      detailOf('b1', 'ja', PARTIAL_VERSION)!.info.template
    ).toBeUndefined();
  });
});

describe('thingDetail of a tile', () => {
  it('describes a block by the recipe id', () => {
    const detail = detailOf('b1')!;

    expect(detail.name).toBe('土のブロック');
    expect(detail.flavor).toBe('土だ。');
    expect(detail.info).toMatchObject({
      categoryLabel: 'ブロック類 > 壁類',
      categoryPath: [
        { id: 'block', name: 'ブロック類' },
        { id: 'wall', name: '壁類' },
      ],
      materialName: '花崗岩',
      level: 10,
      extras: [],
      stats: null,
    });
    expect(detail.info).toMatchObject({
      weightText: '0.10s',
      value: 200,
      chance: 0,
    });
    expect(detail.chips).toEqual(['願い不可']);
    expect(detail.info.disassembly).toBeUndefined();
    expect(detail.raw.idThing).toBe('block');
    expect(detail.recipes.crafting).toMatchObject([
      {
        product: { kind: 'thing', id: 'b1', name: '土のブロック' },
        level: 10,
        facilities: [{ id: 'factory_block' }],
        ingredients: [{ count: 1, candidates: [{ id: 'log' }] }],
      },
    ]);
    expect(detail.recipes.processing).toEqual([]);
    expect(detail.uses).toEqual({ crafting: [], processing: [] });
    expect(detail.recipeHeadings.makes).toContain('土のブロック');
  });

  it('describes a floor, its platform, a floor decoration and an object', () => {
    expect(detailOf('f6')!.name).toBe('石の床');
    expect(detailOf('f6-b')!.name).toBe('石の床 (プラットフォーム)');
    expect(detailOf('f6-b', 'en')!.name).toBe('stone floor (Platform)');
    expect(detailOf('d2')!.name).toBe('縁石');
    expect(detailOf('o20', 'en')!.name).toBe('stump');
    expect(detailOf('f6-b')!.recipes.crafting).toMatchObject([
      { facilities: [{ id: 'factory_platform' }] },
    ]);
  });

  it('takes one log for the components "-"', () => {
    expect(detailOf('b3')!.recipes.crafting).toMatchObject([
      { ingredients: [{ count: 1, candidates: [{ id: 'log' }] }] },
    ]);
  });

  it.each([
    'b0',
    'b4',
    'b6',
    'b7',
    'b9999',
    'b2-p',
    'f7-b',
    'f8',
    'f9',
    'f9-b',
    'f10',
    'f10-b',
  ])('has no page for %s', (id) => {
    expect(detailOf(id)).toBeUndefined();
  });

  it('gives a platform to a floor that has noFloor', () => {
    expect(detailOf('f8-b')!.name).toBe('足場専用 (プラットフォーム)');
  });

  it('leaves out what the version has no thing for', () => {
    const { info, chips } = detailOf('b1', 'ja', PARTIAL_VERSION)!;

    expect(info.weightText).toBeUndefined();
    expect(info.value).toBeUndefined();
    expect(info.chance).toBeUndefined();
    expect(chips).toEqual([]);
  });

  it('prefers the thing of the same id', () => {
    expect(detailOf('b5')!.name).toBe('本物');
    expect(craftableNames('factory_block')).not.toContain('偽物');
  });
});

describe('craftables of a workshop with tiles', () => {
  it('sorts by the level, then in the order of registration', () => {
    expect(craftableNames('factory_floor')).toEqual([
      '橋なし床',
      '板',
      '石の床',
      '縁石',
      '切り株',
    ]);
  });

  it('lists the blocks, the platforms and the carvings', () => {
    expect(craftableNames('factory_block')).toEqual(['土のブロック', '足場']);
    expect(craftableNames('factory_platform')).toEqual([
      '石の床 (プラットフォーム)',
      '足場専用 (プラットフォーム)',
    ]);
    expect(craftableNames('tool_carving')).toEqual(['石壁']);
  });

  it('uses the tables that the version has', () => {
    expect(craftableNames('factory_floor', PARTIAL_VERSION)).toEqual([
      '板',
      '縁石',
    ]);
  });

  it('shows only the things without the tile tables', () => {
    expect(craftableNames('factory_floor', NO_TILES_VERSION)).toEqual(['板']);
    expect(detailOf('b1', 'ja', NO_TILES_VERSION)).toBeUndefined();
    expect(detailOf('block', 'ja', NO_TILES_VERSION)!.variations).toEqual([]);
  });
});

describe('uses of an ingredient of tiles', () => {
  it('lists the tiles and matches the craftables', () => {
    expect(namesOf(detailOf('log')!.uses.crafting)).toEqual([
      '石壁',
      '橋なし床',
      '板',
      '石の床',
      '石の床 (プラットフォーム)',
      '足場専用 (プラットフォーム)',
      '縁石',
      '切り株',
      '土のブロック',
      '足場',
    ]);
  });
});

describe('variations of the things that tiles are made as', () => {
  const variationsOf = (id: string) =>
    detailOf(id)!.variations.map((variation) => variation.id);

  it('lists what can be crafted, in the order of the CSV', () => {
    expect(variationsOf('block')).toEqual(['b1', 'b3']);
    expect(variationsOf('wall')).toEqual(['b2']);
    expect(variationsOf('floor')).toEqual(['f6', 'f7']);
    expect(variationsOf('platform')).toEqual(['f6-b', 'f8-b']);
    expect(variationsOf('deco')).toEqual(['d2']);
    expect(variationsOf('obj')).toEqual(['o20']);
    expect(variationsOf('log')).toEqual([]);
  });

  it('names the heading after the thing', () => {
    expect(detailOf('floor')!.variationsHeading).toBe('床の種類');
  });
});

const listOf = (version = VERSION, locale = 'ja') =>
  thingListData(version, locale);

const rowOf = (id: string, version = VERSION) =>
  listOf(version).rows.find((row) => row.id === id)!;

const thingIds = new Set<string>(thingRows.map((row) => row.id));

const tileIdsOf = (rows: { id: string }[]) =>
  rows.map(({ id }) => id).filter((id) => !thingIds.has(id));

const LISTED_TILES = [
  'b1',
  'b2',
  'b3',
  'f6',
  'f7',
  'f6-b',
  'f8-b',
  'd2',
  'o20',
];

describe('thingListData with tiles', () => {
  it('puts the tiles after the things, in the order of registration', () => {
    const ids = listOf().rows.map((row) => row.id);

    const listedThings = thingRows
      .map((row) => row.id)
      .filter((id) => !TEMPLATE_IDS.includes(id));
    expect(ids).toEqual([...listedThings, ...LISTED_TILES]);
  });

  it('keeps the things that no tile of the version is made as', () => {
    expect(listOf(NO_TILES_VERSION).rows.map((row) => row.id)).toEqual(
      thingRows.map((row) => row.id)
    );
  });

  it('lists exactly the tiles that have a detail', () => {
    const candidates = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20].flatMap((n) => [
      `b${n}`,
      `b${n}-p`,
      `f${n}`,
      `f${n}-b`,
      `d${n}`,
      `o${n}`,
    ]);
    const detailed = candidates.filter(
      (id) => !thingIds.has(id) && detailOf(id)
    );

    expect(tileIdsOf(listOf().rows).sort()).toEqual(detailed.sort());
  });

  it('takes the values of the tile and of its thing', () => {
    expect(rowOf('b1')).toMatchObject({
      name: '土のブロック',
      sortName: '土のブロック',
      categoryId: 'wall',
      categoryPath: ['wall', 'block'],
      materialAlias: 'granite',
      materialName: '花崗岩',
      hardness: 30,
      level: 10,
      weight: 100,
      value: 200,
      chance: 0,
      quality: 0,
      electricity: 0,
      flags: ['noWish'],
      stats: null,
    });
  });

  it('shows the same values as the detail', () => {
    for (const id of LISTED_TILES) {
      const row = rowOf(id);
      const { name, info } = detailOf(id)!;
      expect([
        row.name,
        row.value,
        row.chance,
        row.level,
        formatWeight(row.weight!),
        row.materialName || '-',
        row.categoryPath,
      ]).toEqual([
        name,
        info.value,
        info.chance,
        info.level,
        info.weightText,
        info.materialName,
        info.categoryPath.map((step) => step.id).reverse(),
      ]);
    }
  });

  it('marks every tile as craftable', () => {
    expect(LISTED_TILES.map((id) => rowOf(id).craftable)).toEqual(
      LISTED_TILES.map(() => true)
    );
  });

  it('has no processing for a tile, as its detail', () => {
    expect(
      LISTED_TILES.map((id) => [
        rowOf(id).processable,
        detailOf(id)!.recipes.processing,
      ])
    ).toEqual(LISTED_TILES.map(() => [false, []]));
  });

  it('leaves the values empty without the thing of the tile', () => {
    const row = rowOf('b1', PARTIAL_VERSION);

    expect([
      row.weight,
      row.value,
      row.chance,
      row.quality,
      row.electricity,
    ]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    expect(row.flags).toEqual([]);
    expect(thingGridRow(row).values).toMatchObject({
      weight: null,
      value: null,
      chance: null,
      quality: null,
      electricity: null,
    });
  });

  it('matches a tile by the name in either language', () => {
    const matches = createThingMatcher({
      ...emptyThingSearchState(),
      query: 'soil',
    });

    expect(
      listOf()
        .rows.map((row) => thingGridRow(row))
        .filter(matches)
        .map((row) => row.id)
    ).toEqual(['b1']);
  });

  it('filters the tiles by the material and the category', () => {
    const idsOf = (filter: { materials?: string[]; categories?: string[] }) =>
      listOf()
        .rows.map((row) => thingGridRow(row))
        .filter(createThingMatcher({ ...emptyThingSearchState(), ...filter }))
        .map((row) => row.id);

    expect(idsOf({ materials: ['granite'] })).toEqual(['b1', 'f6', 'f6-b']);
    expect(idsOf({ categories: ['wall'] })).toEqual(['b1', 'b2']);
  });

  it('offers the materials and the categories of the tiles', () => {
    const data = listOf();

    expect(data.materialOptions.map(({ key }) => key)).toEqual(['granite']);
    expect(data.categories.map(({ id }) => id)).toContain('wall');
  });

  it('lists the things alone without the tile tables', () => {
    expect(tileIdsOf(listOf(NO_TILES_VERSION).rows)).toEqual([]);
  });

  it('lists the tiles of the tables that the version has', () => {
    expect(tileIdsOf(listOf(PARTIAL_VERSION).rows)).toEqual([
      'b1',
      'b2',
      'b3',
      'd2',
    ]);
  });
});

describe('categories of tiles', () => {
  it('gives a page to a category that only tiles are in', () => {
    expect(thingCategoryPageIds(VERSION)).toContain('wall');
    expect(thingCategoryPageIds(NO_TILES_VERSION)).not.toContain('wall');
    expect(thingCategoryTree(VERSION, 'ja')).toContainEqual({
      id: 'wall',
      name: '壁類',
      depth: 1,
    });
  });

  it('lists and counts the tiles on the category pages', () => {
    const data = thingCategoryPageData(VERSION, 'block', 'ja')!;

    expect(data.list.rows.map((row) => row.id)).toEqual(['b1', 'b2']);
    expect(data.children).toEqual([{ id: 'wall', name: '壁類', count: 2 }]);
  });

  it('names the category of the page itself on its rows', () => {
    const { list } = thingCategoryPageData(VERSION, 'wall', 'ja')!;

    expect(thingCategoryNames(list).get('wall')).toBe('壁類');
    expect(list.categories.map(({ id }) => id)).not.toContain('wall');
  });
});

describe('raw data of tiles', () => {
  const columnsOf = (version = VERSION) => listOf(version).rawColumns;
  const columnOf = (name: string, version = VERSION) =>
    columnsOf(version).find((column) => column.name === name);

  it('has the columns of things.csv alone', () => {
    expect(columnsOf().map(({ name }) => name)).toEqual([...THING_COLUMNS]);
  });

  it('takes the cells of the tiles into the type of a column', () => {
    expect(columnOf('sort', NO_TILES_VERSION)!.numeric).toBe(true);
    expect(columnOf('sort')!.numeric).toBe(false);
  });

  it('shows the cells of the tile table', () => {
    const extra = thingExtraOf(VERSION, 'b1', columnsOf())!;

    expect(extra.enchantValues).toEqual({});
    expect(extra.raw).toMatchObject({
      sort: 'first',
      value: 10,
      chance: 99,
      weight: null,
      note: '',
    });
    expect(extra.raw).not.toHaveProperty('onlyTile');
  });
});
