import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from './db';
import { toCsv } from './testing/csv';
import { thingCategoryPageData, thingDetail, thingListData } from './thingPage';

const VERSION = 'test-thing-origin';
// A version from before the _origin column.
const NO_COLUMN_VERSION = 'test-thing-origin-none';

const THING_COLUMNS = [
  'id',
  'name_JP',
  'name',
  'category',
  'trait',
  'factory',
  'components',
  'quality',
  'tag',
  '_origin',
] as const;

const thingRows = [
  { id: 'plank', name_JP: '板', category: 'wood' },
  {
    id: 'vegi',
    name_JP: '野菜',
    name: 'vegetable',
    category: 'veg',
    factory: 'self',
    components: 'plank',
  },
  {
    id: 'carrot',
    name_JP: 'にんじん',
    name: 'carrot',
    category: 'veg',
    _origin: 'vegi',
  },
  // Its category differs from that of vegi.
  {
    id: 'shiitake',
    name_JP: 'しいたけ',
    name: 'shiitake',
    category: 'mushroom',
    _origin: 'vegi',
  },
  {
    id: 'relic_vegi',
    name_JP: '幻の野菜',
    name: 'relic vegetable',
    category: 'veg',
    quality: '4',
    _origin: 'vegi',
  },
  {
    id: 'blessed_vegi',
    name_JP: '聖なる野菜',
    name: 'blessed vegetable',
    category: 'veg',
    quality: '4',
    tag: 'allowIngredient',
    _origin: 'vegi',
  },
  // No crafting tool takes a slice of fish.
  {
    id: 'slice',
    name_JP: '切り身',
    name: 'slice',
    category: 'veg',
    trait: 'FoodFishSlice',
    _origin: 'vegi',
  },
  {
    id: 'soup',
    name_JP: 'スープ',
    category: 'wood',
    factory: 'self',
    components: 'vegi',
  },
  { id: 'flour', name_JP: '粉', category: 'wood' },
  { id: 'bench', name_JP: '台', category: 'wood', trait: 'Workbench' },
  {
    id: 'desk',
    name_JP: '机',
    category: 'wood',
    trait: 'Workbench',
    _origin: 'bench',
  },
  {
    id: 'box',
    name_JP: '箱',
    category: 'wood',
    factory: 'bench',
    components: 'plank',
  },
  {
    id: 'oven',
    name_JP: 'オーブン',
    category: 'wood',
    trait: 'Oven',
    factory: 'self',
    components: 'plank',
  },
  {
    id: 'oven_a',
    name_JP: '石のオーブン',
    category: 'wood',
    trait: 'Oven',
    _origin: 'oven',
  },
  {
    id: 'oven_b',
    name_JP: '鉄のオーブン',
    category: 'wood',
    trait: 'Oven',
    _origin: 'oven',
  },
  {
    id: 'bread',
    name_JP: 'パン',
    category: 'wood',
    factory: 'oven',
    components: 'plank',
  },
  { id: 'mill', name_JP: '製粉機', category: 'wood', trait: 'Mill' },
  {
    id: 'hand_mill',
    name_JP: '石臼',
    category: 'wood',
    trait: 'Mill',
    _origin: 'mill',
  },
];

beforeAll(() => {
  const tables = {
    materials: toCsv(['alias', 'name_JP', 'name'], [{ alias: 'oak' }]),
    elements: toCsv(
      [
        'id',
        'alias',
        'name_JP',
        'name',
        'parentFactor',
        'lvFactor',
        'encFactor',
        'mtp',
        'LV',
        'chance',
        'value',
        'sort',
        'eleP',
        'cooldown',
        'charge',
        'radius',
        'max',
        'partySkill',
      ],
      [{ id: '261', alias: 'handicraft', name_JP: '製作', name: 'Crafting' }]
    ),
    categories: toCsv(
      ['id', 'name_JP', 'name', '_parent'],
      [
        { id: 'wood', name_JP: '木材', name: 'Wood' },
        { id: 'food', name_JP: '食料', name: 'Food' },
        { id: 'veg', name_JP: '野菜類', name: 'Vegetables', _parent: 'food' },
        {
          id: 'mushroom',
          name_JP: 'キノコ',
          name: 'Mushrooms',
          _parent: 'food',
        },
      ]
    ),
    recipes: toCsv(
      ['id', 'factory', 'type', 'thing', 'num', 'ing1'],
      [
        {
          id: '1',
          factory: 'Mill',
          type: 'Resource',
          thing: 'flour',
          num: '1',
          ing1: 'vegi',
        },
      ]
    ),
  };
  registerVersionData(
    VERSION,
    { ...tables, things: toCsv(THING_COLUMNS, thingRows) },
    {}
  );
  registerVersionData(
    NO_COLUMN_VERSION,
    {
      ...tables,
      things: toCsv(
        THING_COLUMNS.filter((column) => column !== '_origin'),
        thingRows
      ),
    },
    {}
  );
});

const detail = (id: string, version = VERSION, locale = 'ja') =>
  thingDetail(version, id, locale)!;

const uses = (id: string, version = VERSION) => {
  const { crafting, processing } = detail(id, version).uses;
  return {
    crafting: crafting.map(({ product }) => product?.id),
    processing: processing.map(({ product }) => product?.id),
  };
};

const facilitiesOf = (id: string, version = VERSION) => {
  const { crafting, processing } = detail(id, version).recipes;
  return [...crafting, ...processing].map(({ facilities }) =>
    facilities.map((facility) => facility.id)
  );
};

const products = (id: string, version = VERSION) =>
  detail(id, version).craftables.crafting.map(({ product }) => product?.id);

describe('the recipes that use a derived thing', () => {
  it('include those of its origin', () => {
    for (const id of ['carrot', 'shiitake']) {
      expect(uses(id)).toEqual({ crafting: ['soup'], processing: ['flour'] });
    }
    expect(detail('carrot').uses.crafting[0].ingredients[0].candidates).toEqual(
      [{ kind: 'thing', id: 'vegi', name: '野菜', matched: true }]
    );
  });

  it('leave out crafting by the origin for an artifact', () => {
    expect(uses('relic_vegi')).toEqual({
      crafting: [],
      processing: ['flour'],
    });
  });

  it('keep crafting by the origin for an artifact of allowIngredient', () => {
    expect(uses('blessed_vegi')).toEqual({
      crafting: ['soup'],
      processing: ['flour'],
    });
  });
});

describe('the recipes that use a slice of fish', () => {
  it('are only those of crafting', () => {
    expect(uses('slice')).toEqual({ crafting: ['soup'], processing: [] });
  });
});

describe('a thing that others are derived from', () => {
  it('is not crafted', () => {
    for (const id of ['vegi', 'oven']) {
      expect(detail(id).recipes.crafting).toEqual([]);
    }
    expect(uses('plank').crafting).toEqual(['box', 'bread']);
  });

  it('is not a facility nor a crafting tool', () => {
    expect(facilitiesOf('bread')).toEqual([['oven_a', 'oven_b']]);
    expect(facilitiesOf('flour')).toEqual([['hand_mill']]);
    expect(products('oven')).toEqual([]);
    expect(detail('mill').craftables.processing).toEqual([]);
  });

  it('gives its factory to the derived things', () => {
    expect(facilitiesOf('box')).toEqual([['desk']]);
    expect(products('desk')).toEqual(['box']);
    expect(products('oven_a')).toEqual(['bread']);
  });
});

describe('the variations of a thing', () => {
  it('are the derived things in the order of things.csv', () => {
    expect(detail('vegi').variations).toEqual([
      { id: 'carrot', name: 'にんじん' },
      { id: 'shiitake', name: 'しいたけ' },
      { id: 'relic_vegi', name: '★幻の野菜' },
      { id: 'blessed_vegi', name: '★聖なる野菜' },
      { id: 'slice', name: '切り身' },
    ]);
    expect(detail('carrot').variations).toEqual([]);
  });

  it('have a heading with the name', () => {
    expect(detail('vegi').variationsHeading).toBe('野菜の種類');
    expect(detail('vegi', VERSION, 'en').variationsHeading).toBe(
      'Kinds of vegetable'
    );
  });
});

const listedIds = (version = VERSION) =>
  thingListData(version, 'ja').rows.map((row) => row.id);

describe('the list of things', () => {
  it('leaves out the templates and keeps the derived things', () => {
    const ids = listedIds();

    for (const id of ['vegi', 'bench', 'oven', 'mill']) {
      expect(ids).not.toContain(id);
    }
    expect(ids).toEqual(
      expect.arrayContaining(['carrot', 'desk', 'oven_a', 'hand_mill'])
    );
  });

  it('leaves the templates out of the category pages and their counts', () => {
    const data = thingCategoryPageData(VERSION, 'veg', 'ja')!;

    expect(data.list.rows.map((row) => row.id)).toEqual([
      'carrot',
      'relic_vegi',
      'blessed_vegi',
      'slice',
    ]);
    expect(thingCategoryPageData(VERSION, 'food', 'ja')!.children).toEqual([
      { id: 'veg', name: '野菜類', count: 4 },
      { id: 'mushroom', name: 'キノコ', count: 1 },
    ]);
  });
});

describe('the detail of a template', () => {
  it('has a chip before the others', () => {
    expect(detail('vegi').chips).toEqual(['ひな形']);
    expect(detail('vegi', VERSION, 'en').chips).toEqual(['Template']);
    expect(detail('carrot').chips).toEqual([]);
    expect(detail('relic_vegi').chips).toEqual(['願い不可']);
  });

  it('is linked from the derived things', () => {
    expect(detail('carrot').info.template).toEqual({
      id: 'vegi',
      name: '野菜',
    });
    expect(detail('carrot', VERSION, 'en').info.template).toEqual({
      id: 'vegi',
      name: 'vegetable',
    });
    expect(detail('vegi').info.template).toBeUndefined();
    expect(detail('plank').info.template).toBeUndefined();
  });
});

describe('a version without the _origin column', () => {
  it('lists every thing and marks none as a template', () => {
    expect(listedIds(NO_COLUMN_VERSION)).toEqual(thingRows.map(({ id }) => id));
    expect(detail('vegi', NO_COLUMN_VERSION).chips).toEqual([]);
    expect(detail('carrot', NO_COLUMN_VERSION).info.template).toBeUndefined();
  });

  it('takes every thing only by its own id', () => {
    expect(uses('carrot', NO_COLUMN_VERSION)).toEqual({
      crafting: [],
      processing: [],
    });
    expect(detail('vegi', NO_COLUMN_VERSION).recipes.crafting).toHaveLength(1);
    expect(detail('vegi', NO_COLUMN_VERSION).variations).toEqual([]);
  });

  it('keeps the facilities', () => {
    expect(facilitiesOf('bread', NO_COLUMN_VERSION)).toEqual([
      ['oven', 'oven_a', 'oven_b'],
    ]);
    expect(facilitiesOf('box', NO_COLUMN_VERSION)).toEqual([['bench']]);
    expect(products('desk', NO_COLUMN_VERSION)).toEqual([]);
  });
});
