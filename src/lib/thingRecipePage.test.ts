import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from './db';
import { allThings } from './models/thing';
import { toCsv } from './testing/csv';
import { thingDetail, thingListData } from './thingPage';

const VERSION = 'test-thing-recipe';
const NO_RECIPES_VERSION = 'test-thing-recipe-none';
const NO_BODY_PARTS_VERSION = 'test-thing-recipe-no-parts';

const THING_COLUMNS = [
  'id',
  'name_JP',
  'name',
  'category',
  'trait',
  'factory',
  'components',
  'chance',
  'LV',
  'quality',
  'tag',
] as const;
const CATEGORY_COLUMNS = ['id', 'name_JP', 'name', '_parent', 'tag'] as const;
const RECIPE_COLUMNS = [
  'id',
  'factory',
  'type',
  'thing',
  'num',
  'ing1',
  'ing2',
  'tag',
] as const;

const things = toCsv(THING_COLUMNS, [
  { id: 'plank', name_JP: '板', name: 'plank', category: 'wood' },
  {
    id: 'rope',
    name_JP: '縄',
    name: 'rope',
    category: 'wood',
    factory: 'bench2',
    components: 'log',
  },
  {
    id: 'bench',
    name_JP: '作業台',
    name: 'workbench',
    category: 'wood',
    trait: 'Workbench',
    factory: 'self',
    components: 'plank/4|rope,+#wood,#empty',
  },
  {
    id: 'arrow',
    name_JP: '矢',
    name: 'arrow',
    category: 'wood',
    trait: 'AmmoArrow',
    factory: 'bench',
    LV: '5',
    components: 'plank@carbone',
  },
  {
    id: 'window',
    name_JP: '窓',
    name: 'window',
    category: 'wood',
    factory: 'bench',
    components: 's',
  },
  {
    id: 'log',
    name_JP: '丸太',
    name: 'log',
    category: 'wood',
  },
  {
    id: 'kiln',
    name_JP: 'かまど',
    name: 'kiln',
    category: 'wood',
    trait: 'Kiln',
  },
  {
    id: 'mold',
    name_JP: '型',
    name: 'mold',
    category: 'wood',
    trait: 'RuneMold',
  },
  {
    id: 'mold_sun',
    name_JP: '陽の型',
    name: 'sun mold',
    category: 'wood',
    trait: 'RuneMoldSun',
  },
  { id: 'rune', name_JP: 'ルーン', name: 'rune', category: 'wood' },
  {
    id: 'knife',
    name_JP: '解体道具',
    name: 'knife',
    category: 'wood',
    trait: 'Butcher',
  },
  {
    id: 'factory_floor',
    name_JP: '床工房',
    name: 'floor factory',
    category: 'wood',
    trait: 'Workbench',
  },
  {
    id: 'bench2',
    name_JP: '大作業台',
    name: 'big bench',
    category: 'wood',
    trait: 'Workbench,carpentry',
  },
  {
    id: 'stew',
    name_JP: '煮込み',
    name: 'stew',
    category: 'dish',
    factory: 'camppot',
    components: 'plank',
  },
  // Listed before camppot itself, which still comes first as a facility.
  {
    id: 'cauldron',
    name_JP: '大釜',
    name: 'cauldron',
    category: 'wood',
    trait: 'Cauldron,alchemy',
  },
  {
    id: 'camppot',
    name_JP: '吊るし鍋',
    name: 'camppot',
    category: 'wood',
    trait: 'CookingPot,cooking',
  },
  {
    id: 'stove',
    name_JP: '調理機',
    name: 'stove',
    category: 'wood',
    trait: 'Stove,cooking',
  },
  {
    id: 'fang',
    name_JP: '牙',
    name: 'fang',
    category: 'bodyparts',
    chance: '100',
  },
  {
    id: 'heart',
    name_JP: '心臓',
    name: 'heart',
    category: 'bodyparts',
    chance: '300',
  },
  // Never drawn: no chance, or in a descendant of bodyparts.
  { id: 'horn', name_JP: '角', name: 'horn', category: 'bodyparts' },
  {
    id: 'eye',
    name_JP: '目',
    name: 'eye',
    category: 'organ',
    chance: '500',
  },
  {
    id: 'smithy',
    name_JP: '鍛冶台',
    name: 'smithy',
    category: 'wood',
    trait: 'Workbench',
  },
  // Listed before the wooden one, which is of a lower level.
  {
    id: 'weapon_anvil',
    name_JP: '古の武器',
    name: 'ancient weapon',
    category: 'wood',
    factory: 'smithy',
    components: 'plank',
    LV: '20',
  },
  {
    id: 'weapon_wood',
    name_JP: '木の武器',
    name: 'wooden weapon',
    category: 'wood',
    factory: 'smithy',
    components: 'plank',
  },
  { id: 'dagger', name_JP: '短剣', name: 'dagger', category: 'wood' },
  // The version has only two of the six weapons.
  { id: 'sword', name_JP: '長剣', name: 'sword', category: 'wood' },
  {
    id: 'orphan',
    name_JP: '孤児',
    name: 'orphan',
    category: 'wood',
    factory: 'nowhere',
    components: 'plank',
  },
  {
    id: 'gel',
    name_JP: 'ゲル',
    name: 'gel',
    category: 'wood',
    factory: 'bench',
    LV: '5',
    components: 'plank@gelatin',
  },
  {
    id: 'abacus',
    name_JP: 'そろばん',
    name: 'abacus',
    category: 'wood',
    factory: 'bench',
    LV: '5',
    components: 'plank',
  },
  {
    id: 'stool',
    name_JP: '椅子',
    name: 'stool',
    category: 'wood',
    factory: 'bench',
    LV: '2',
    components: 'plank',
  },
  {
    id: 'writer',
    name_JP: '書道具',
    name: 'writer',
    category: 'wood',
    trait: 'ToolTalisman',
  },
  { id: 'talisman', name_JP: '霊符', name: 'talisman', category: 'wood' },
  {
    id: 'dyer',
    name_JP: '染料釜',
    name: 'dyer',
    category: 'wood',
    trait: 'DyeMaker',
  },
  // Its category is a descendant of wood.
  { id: 'oak', name_JP: '樫', name: 'oak', category: 'timber' },
  // A fixed artifact.
  {
    id: 'relic',
    name_JP: '遺物',
    name: 'relic',
    category: 'wood',
    quality: '4',
  },
  { id: 'dye', name_JP: '染料', name: 'dye', category: 'wood' },
  // An artifact that crafting takes by its category too.
  {
    id: 'blessed',
    name_JP: '聖遺物',
    name: 'blessed relic',
    category: 'wood',
    quality: '4',
    tag: 'allowIngredient',
  },
  // Names the artifact itself.
  {
    id: 'shrine',
    name_JP: '祠',
    name: 'shrine',
    category: 'wood',
    factory: 'self',
    components: 'relic',
  },
]);
const categories = toCsv(CATEGORY_COLUMNS, [
  { id: 'wood', name_JP: '木材', name: 'Wood', tag: 'dye' },
  { id: 'timber', name_JP: '材木', name: 'Timber', _parent: 'wood' },
  { id: 'empty', name_JP: '空', name: 'Empty' },
  { id: 'bodyparts', name_JP: '部位', name: 'Body parts' },
  { id: 'organ', name_JP: '器官', name: 'Organ', _parent: 'bodyparts' },
  { id: 'meal', name_JP: '食事', name: 'Meal' },
  { id: 'dish', name_JP: '料理', name: 'Dish', _parent: 'meal' },
]);
const langGeneral = toCsv(
  ['id', 'text_JP', 'text'],
  [
    { id: 'ingCat', text_JP: '#1(カテゴリ)', text: '#1(category)' },
    { id: 'tag_carbone', text_JP: '炭', text: 'Carbon' },
  ]
);
const materials = toCsv(
  ['alias', 'name_JP', 'name'],
  [
    { alias: 'carbone', name_JP: '炭', name: 'carbon' },
    { alias: 'jelly', name_JP: 'ゼリー', name: 'jelly' },
  ]
);
const ELEMENT_COLUMNS = [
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
] as const;
const elements = toCsv(ELEMENT_COLUMNS, [
  { id: '255', alias: 'carpentry', name_JP: '木工', name: 'Carpentry' },
  { id: '261', alias: 'handicraft', name_JP: '製作', name: 'Crafting' },
  { id: '256', alias: 'alchemy', name_JP: '錬金', name: 'Alchemy' },
  { id: '257', alias: 'cooking', name_JP: '料理', name: 'Cooking' },
]);

beforeAll(() => {
  const tables = { things, categories, materials, langGeneral, elements };
  registerVersionData(
    VERSION,
    {
      ...tables,
      recipes: toCsv(RECIPE_COLUMNS, [
        {
          id: '1',
          factory: 'Kiln',
          type: 'Resource',
          thing: 'log%carbone',
          num: '2+r(2)',
          ing1: 'log',
        },
        {
          id: '2',
          factory: 'RuneMold',
          type: 'RuneMold',
          num: '1',
          ing1: 'plank',
          ing2: 'notImplemented',
        },
        {
          id: '3',
          factory: 'Butcher',
          type: 'Butcher',
          num: '1',
          ing1: '#wood',
        },
        {
          id: '4',
          factory: 'Kiln',
          type: 'Resource',
          thing: 'plank',
          num: '1',
          ing1: 'log',
          tag: 'debug',
        },
        {
          id: '5',
          factory: 'Kiln',
          type: 'Resource',
          thing: 'rope',
          num: '1',
          ing1: 'plank',
        },
        {
          id: '6',
          factory: 'DyeMaker',
          type: 'Dye',
          thing: 'mold',
          num: '1',
          ing1: 'rope',
          ing2: 'any',
        },
        {
          id: '7',
          factory: 'Talisman',
          type: 'Talisman',
          num: '1',
          ing1: 'plank',
          ing2: 'rope',
        },
        {
          id: '8',
          factory: 'RuneMold',
          type: 'RuneMold',
          num: '1',
          ing1: '#wood',
          ing2: 'notImplemented',
        },
      ]),
    },
    {}
  );
  registerVersionData(NO_RECIPES_VERSION, tables, {});
  registerVersionData(
    NO_BODY_PARTS_VERSION,
    {
      ...tables,
      things: toCsv(THING_COLUMNS, [
        { id: 'knife', category: 'wood', trait: 'Butcher' },
        { id: 'dagger', category: 'wood' },
      ]),
      recipes: toCsv(RECIPE_COLUMNS, [
        { id: '3', factory: 'Butcher', type: 'Butcher', ing1: '#wood' },
      ]),
    },
    {}
  );
});

const detail = (id: string, locale = 'ja', version = VERSION) =>
  thingDetail(version, id, locale)!;

const link = (id: string, name: string) => ({ kind: 'thing', id, name });
const woodCategory = {
  kind: 'category',
  id: 'wood',
  name: '木材(カテゴリ)',
};

describe('the recipes of a thing detail', () => {
  it('lists the ingredients with the links', () => {
    expect(detail('bench').recipes).toEqual({
      crafting: [
        {
          product: link('bench', '作業台'),
          level: 0,
          facilities: [{ kind: 'text', id: 'self', name: '簡易製作' }],
          outcomes: [],
          quantity: '',
          ingredients: [
            {
              optional: false,
              count: 4,
              candidates: [link('plank', '板'), link('rope', '縄')],
            },
            { optional: true, count: 1, candidates: [woodCategory] },
            // The category has no page.
            {
              optional: false,
              count: 1,
              candidates: [{ kind: 'text', id: 'empty', name: '空(カテゴリ)' }],
            },
          ],
        },
      ],
      processing: [],
    });
  });

  it('links the facility and shows the yield and the material tag', () => {
    expect(detail('arrow').recipes.crafting).toEqual([
      {
        product: link('arrow', '矢'),
        level: 5,
        facilities: [link('bench', '作業台')],
        outcomes: [],
        quantity: '×40',
        ingredients: [
          {
            optional: false,
            count: 1,
            candidates: [link('plank', '板(炭)')],
          },
        ],
      },
    ]);
  });

  it('is empty for a recipe with an ingredient that does not exist', () => {
    expect(detail('window').recipes).toEqual({
      crafting: [],
      processing: [],
    });
  });

  it('names the product of a material and skips a debug recipe', () => {
    expect(detail('log').recipes).toMatchObject({
      crafting: [],
      processing: [
        {
          facilities: [link('kiln', 'かまど')],
          product: link('log', '丸太(炭)'),
          level: null,
          quantity: '×2〜(ランダム)',
        },
      ],
    });
    expect(detail('log', 'en').recipes.processing[0].quantity).toBe(
      '×2+ (random)'
    );
    expect(detail('plank').recipes.processing).toEqual([]);
  });

  it('names a material the same way for a product and an ingredient', () => {
    expect(detail('log', 'en').recipes.processing[0].product?.name).toBe(
      'log(Carbon)'
    );
    expect(
      detail('arrow', 'en').recipes.crafting[0].ingredients[0].candidates[0]
        .name
    ).toBe('plank(Carbon)');
  });

  it('shows the race tag gelatin as the material jelly', () => {
    expect(
      detail('gel').recipes.crafting[0].ingredients[0].candidates[0].name
    ).toBe('板(ゼリー)');
  });

  it('is empty for a facility that the version does not have', () => {
    expect(detail('orphan').recipes.crafting).toEqual([]);
  });

  it('gives at least one talisman, as many as the spellbook allows', () => {
    expect(detail('talisman').recipes.processing[0].quantity).toBe('×1〜');
  });

  it('separates the crafting and the processing of one thing', () => {
    const { crafting, processing } = detail('rope').recipes;
    expect(crafting.map(({ facilities }) => facilities)).toEqual([
      [link('bench2', '大作業台')],
    ]);
    expect(processing.map(({ facilities }) => facilities)).toEqual([
      [link('kiln', 'かまど')],
    ]);
  });

  it('lists every facility that can craft it, its own factory first', () => {
    expect(detail('stew').recipes.crafting[0].facilities).toEqual([
      link('camppot', '吊るし鍋'),
      link('cauldron', '大釜'),
      link('stove', '調理機'),
    ]);
  });

  it('lists every crafter of the recipe', () => {
    expect(detail('rune').recipes.processing[0].facilities).toEqual([
      link('mold', '型'),
      link('mold_sun', '陽の型'),
    ]);
  });
});

describe('the craftables of a thing detail', () => {
  it('lists the crafting by level, then by the row of things.csv', () => {
    const { crafting, processing } = detail('bench').craftables;
    expect(crafting.map(({ product }) => product)).toEqual([
      link('stool', '椅子'),
      link('arrow', '矢'),
      link('gel', 'ゲル'),
      link('abacus', 'そろばん'),
    ]);
    expect(crafting.map(({ level }) => level)).toEqual([2, 5, 5, 5]);
    expect(crafting[1].quantity).toBe('×40');
    expect(processing).toEqual([]);
  });

  it('lists a thing for each facility that the thing names', () => {
    for (const id of ['camppot', 'cauldron', 'stove']) {
      expect(
        detail(id).craftables.crafting.map(({ product }) => product?.id)
      ).toEqual(['stew']);
    }
  });

  it('lists the recipes of a crafter as processing', () => {
    expect(detail('kiln').craftables).toEqual({
      crafting: [],
      processing: [
        {
          facilities: [link('kiln', 'かまど')],
          product: link('log', '丸太(炭)'),
          level: null,
          outcomes: [],
          quantity: '×2〜(ランダム)',
          ingredients: [
            { optional: false, count: 1, candidates: [link('log', '丸太')] },
          ],
        },
        {
          facilities: [link('kiln', 'かまど')],
          product: link('rope', '縄'),
          level: null,
          outcomes: [],
          quantity: '',
          ingredients: [
            { optional: false, count: 1, candidates: [link('plank', '板')] },
          ],
        },
      ],
    });
  });

  it('expands any to the categories tagged dye', () => {
    expect(
      detail('dyer').craftables.processing[0].ingredients[1].candidates
    ).toEqual([woodCategory]);
  });

  it('has no recipes of crafters without recipes.csv', () => {
    const none = { crafting: [], processing: [] };
    expect(detail('kiln', 'ja', NO_RECIPES_VERSION).craftables).toEqual(none);
    expect(detail('log', 'ja', NO_RECIPES_VERSION).recipes).toEqual(none);
  });
});

describe('the recipes that use a thing', () => {
  const products = (id: string) => {
    const { crafting, processing } = detail(id).uses;
    return {
      crafting: crafting.map(({ product }) => product?.id ?? null),
      processing: processing.map(({ product }) => product?.id ?? null),
    };
  };

  it('lists crafting by level then row, processing as in recipes.csv', () => {
    // bench takes plank in two ingredients and is listed once. window and
    // orphan cannot be crafted, and the recipe of the debug tag is skipped.
    expect(products('plank')).toEqual({
      crafting: [
        'bench',
        'stew',
        'weapon_wood',
        'stool',
        'arrow',
        'gel',
        'abacus',
        'weapon_anvil',
      ],
      processing: ['rune', null, 'rope', 'mold', 'talisman', 'rune'],
    });
  });

  it('includes the recipes of its category and of an ancestor of it', () => {
    // #wood of the workbench and of butchering, and any of the dye maker.
    expect(products('oak')).toEqual({
      crafting: ['bench'],
      processing: [null, 'mold', 'rune'],
    });
  });

  it('leaves out what a rune mold and any do not take from an artifact', () => {
    expect(products('relic').processing).toEqual([null]);
  });

  it('takes an artifact for crafting only by its id', () => {
    expect(products('relic').crafting).toEqual(['shrine']);
  });

  it('takes an artifact of allowIngredient by its category too', () => {
    expect(products('blessed').crafting).toEqual(['bench']);
  });

  it('leaves out the dye from any of the dye maker', () => {
    expect(products('dye').processing).toEqual([null, 'rune']);
  });

  it('matches a thing to an ingredient with a material tag', () => {
    const arrow = detail('plank').uses.crafting.find(
      ({ product }) => product?.id === 'arrow'
    );
    expect(arrow?.ingredients[0].candidates).toEqual([
      { ...link('plank', '板(炭)'), matched: true },
    ]);
  });

  it('marks the alternatives that the thing matches', () => {
    expect(detail('rope').uses.crafting[0].ingredients).toEqual([
      {
        optional: false,
        count: 4,
        candidates: [
          link('plank', '板'),
          { ...link('rope', '縄'), matched: true },
        ],
      },
      {
        optional: true,
        count: 1,
        candidates: [{ ...woodCategory, matched: true }],
      },
      {
        optional: false,
        count: 1,
        candidates: [{ kind: 'text', id: 'empty', name: '空(カテゴリ)' }],
      },
    ]);
  });

  it('marks no alternative in the other lists', () => {
    const { recipes, craftables } = detail('bench');
    for (const { ingredients } of [
      ...recipes.crafting,
      ...craftables.crafting,
    ]) {
      for (const { candidates } of ingredients) {
        for (const candidate of candidates) {
          expect(candidate).not.toHaveProperty('matched');
        }
      }
    }
  });

  it('is empty for a thing that nothing takes', () => {
    expect(detail('stew').uses).toEqual({ crafting: [], processing: [] });
  });
});

describe('the headings of the recipes', () => {
  it('name the thing', () => {
    expect(detail('bench').recipeHeadings).toEqual({
      makes: '作業台を作るレシピ',
      uses: '作業台を使うレシピ',
      crafting: '作業台でクラフトできるアイテム',
      processing: '作業台で加工して作れるアイテム',
    });
    expect(detail('bench', 'en').recipeHeadings).toEqual({
      makes: 'Recipes to make workbench',
      uses: 'Recipes using workbench',
      crafting: 'Items craftable at workbench',
      processing: 'Items made by processing at workbench',
    });
  });
});

describe('the craft skill of a facility', () => {
  const skill = (id: string, locale = 'ja') =>
    detail(id, locale).info.craftSkill;

  it('is the parameter of the trait, or handicraft without it', () => {
    expect(skill('bench2')).toBe('木工');
    expect(skill('bench2', 'en')).toBe('Carpentry');
    expect(skill('factory_floor')).toBe('製作');
  });

  it('is alchemy for the dye maker', () => {
    expect(skill('dyer')).toBe('錬金');
  });

  it('is cooking for a cauldron that makes only dishes', () => {
    expect(skill('cauldron')).toBe('料理');
  });

  it('is absent for a thing that is not a facility', () => {
    expect(detail('plank').info).not.toHaveProperty('craftSkill');
  });
});

describe('the recipes of a weapon', () => {
  it('lists them by level, as the other lists', () => {
    expect(
      detail('dagger').recipes.crafting.map(({ product }) => product?.id)
    ).toEqual(['weapon_wood', 'weapon_anvil']);
  });
});

describe('the recipes whose product is random', () => {
  const bodyParts = [
    { target: link('fang', '牙'), chance: '25.0%' },
    { target: link('heart', '心臓'), chance: '75.0%' },
  ];
  const weapons = [
    { target: link('dagger', '短剣'), chance: '16.7%' },
    { target: link('sword', '長剣'), chance: '16.7%' },
  ];

  it('gives one of the body parts by their chances on the tool', () => {
    expect(detail('knife').craftables.processing).toMatchObject([
      { product: null, outcomes: bodyParts, quantity: '' },
    ]);
  });

  it('shows the butchering on the page of each body part', () => {
    for (const id of ['fang', 'heart']) {
      expect(detail(id).recipes.processing).toMatchObject([
        { facilities: [link('knife', '解体道具')], outcomes: bodyParts },
      ]);
    }
    for (const id of ['horn', 'eye']) {
      expect(detail(id).recipes.processing).toEqual([]);
    }
  });

  it('gives one of the weapons for a weapon recipe', () => {
    expect(detail('smithy').craftables.crafting).toMatchObject([
      { product: link('weapon_wood', '木の武器'), outcomes: weapons },
      { product: link('weapon_anvil', '古の武器'), outcomes: weapons },
    ]);
    expect(detail('weapon_wood').recipes.crafting).toMatchObject([
      { outcomes: weapons },
    ]);
  });

  it('shows the weapon recipe on the page of each weapon', () => {
    for (const id of ['dagger', 'sword']) {
      expect(detail(id).recipes.crafting).toMatchObject([
        { facilities: [link('smithy', '鍛冶台')], outcomes: weapons },
        { facilities: [link('smithy', '鍛冶台')], outcomes: weapons },
      ]);
    }
  });
});

describe('the two sides of the recipes', () => {
  it('has no butchering without anything to draw', () => {
    expect(
      detail('knife', 'ja', NO_BODY_PARTS_VERSION).craftables.processing
    ).toEqual([]);
  });

  it('list a thing on a facility exactly when its page lists the facility', () => {
    const itemSide = new Set<string>();
    const facilitySide = new Set<string>();
    for (const { id } of allThings(VERSION)) {
      const { recipes, craftables } = detail(id);
      for (const kind of ['crafting', 'processing'] as const) {
        for (const { facilities } of recipes[kind]) {
          for (const facility of facilities) {
            if (facility.kind === 'thing') {
              itemSide.add(`${kind} ${id} ${facility.id}`);
            }
          }
        }
        for (const { product, outcomes } of craftables[kind]) {
          const targets = [product, ...outcomes.map(({ target }) => target)];
          for (const made of targets) {
            if (made) facilitySide.add(`${kind} ${made.id} ${id}`);
          }
        }
      }
    }
    expect([...itemSide].sort()).toEqual([...facilitySide].sort());
  });
});

describe('craftable of a list row', () => {
  const rows = () => thingListData(VERSION, 'ja').rows;
  const craftableOf = (id: string) =>
    rows().find((row) => row.id === id)!.craftable;

  it('is true exactly when the detail has a crafting recipe', () => {
    expect(rows().map(({ id, craftable }) => [id, craftable])).toEqual(
      rows().map(({ id }) => [id, detail(id).recipes.crafting.length > 0])
    );
  });

  it('needs the facility and the ingredients of the recipe', () => {
    expect(craftableOf('bench')).toBe(true);
    expect(craftableOf('orphan')).toBe(false);
    expect(craftableOf('window')).toBe(false);
  });

  it('does not count processing', () => {
    expect(craftableOf('talisman')).toBe(false);
  });

  it('counts a weapon that a weapon recipe can give', () => {
    expect(craftableOf('dagger')).toBe(true);
  });

  it('does not count a weapon without any weapon recipe', () => {
    const { rows } = thingListData(NO_BODY_PARTS_VERSION, 'ja');
    expect(rows.find(({ id }) => id === 'dagger')!.craftable).toBe(false);
  });
});

describe('processable of a list row', () => {
  const rows = (version = VERSION) => thingListData(version, 'ja').rows;
  const rowOf = (id: string) => rows().find((row) => row.id === id)!;
  const processableOf = (id: string) => rowOf(id).processable;

  it('is true exactly when the detail has a processing recipe', () => {
    expect(rows().map(({ id, processable }) => [id, processable])).toEqual(
      rows().map(({ id }) => [id, detail(id).recipes.processing.length > 0])
    );
  });

  it('counts a thing that only processing makes', () => {
    expect(processableOf('talisman')).toBe(true);
  });

  it('is apart from craftable', () => {
    expect(rowOf('rope')).toMatchObject({
      craftable: true,
      processable: true,
    });
  });

  it('counts only what can be drawn for a random product', () => {
    expect(processableOf('fang')).toBe(true);
    expect(processableOf('horn')).toBe(false);
  });

  it('does not count a debug recipe', () => {
    expect(processableOf('plank')).toBe(false);
  });

  it('is false for every row without recipes.csv', () => {
    const values = rows(NO_RECIPES_VERSION).map((row) => row.processable);
    expect(values).toEqual(values.map(() => false));
  });
});
