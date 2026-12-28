import { beforeAll, describe, expect, it } from 'vitest';
import {
  AdvancedSearchState,
  createNewCondition,
  isConditionGroup,
} from './advancedSearchTypes';
import { serializeAdvancedSearch } from './advancedSearchUtils';
import { registerVersionData } from './db';
import { resources } from './i18n-resources';
import { toCsv } from './testing/csv';
import { thingExtraOf, thingListData, ThingListData } from './thingPage';
import {
  CHOICE_FIELDS,
  createThingMatcher,
  defaultThingPresets,
  emptyThingSearchState,
  needsThingExtras,
  PRESET_COLUMNS,
  searchParamsOf,
  searchStateFromParams,
  thingColumnVisibility,
  thingFieldInfoList,
  thingFlagOptions,
  thingGridRow,
  ThingGridRow,
  ThingSearchState,
  thingSearchValidity,
} from './thingSearch';

const VERSION = 'test-thing-search';

const THING_COLUMNS = [
  'id',
  'name_JP',
  'name',
  'category',
  'value',
  'LV',
  'chance',
  'quality',
  'weight',
  'electricity',
  'elements',
  'offense',
  'defense',
  'substats',
  'tag',
  'defMat',
  'memo',
] as const;
const CATEGORY_COLUMNS = ['id', 'name_JP', 'name', '_parent', 'slot', 'skill'];
const MATERIAL_COLUMNS = ['id', 'alias', 'name_JP', 'name', 'hardness'];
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

let data: ThingListData;
let plainRows: ThingGridRow[];
let fullRows: ThingGridRow[];

beforeAll(() => {
  registerVersionData(
    VERSION,
    {
      things: toCsv(THING_COLUMNS, [
        {
          id: 'blade',
          name_JP: 'ブレード',
          name: 'blade',
          category: 'sword',
          LV: '10',
          value: '300',
          offense: '1,6,2,3',
          defense: '1,2',
          substats: '15',
          elements: 'eleFire/20,critical/10,STR/2',
          defMat: 'iron',
          memo: 'a',
        },
        {
          id: 'plain_blade',
          name_JP: 'なまくら',
          name: 'plain blade',
          category: 'sword',
          LV: '1',
          offense: '1,4,0,0',
          defMat: 'wood',
          tag: 'noShop',
        },
        {
          id: 'apple',
          name_JP: 'りんご',
          name: 'apple',
          category: 'food',
          elements: 'nutrition/30,eleFire,STR/4,END/-2',
          weight: '300',
          tag: 'noWish',
          defMat: 'fruit',
        },
        {
          id: 'amulet',
          name_JP: '護符',
          name: 'amulet',
          category: 'misc',
          LV: '5',
          elements: 'critical/-5',
          tag: 'craft_bonus/eleFire/10,noShop',
        },
        {
          id: 'brick',
          name_JP: 'レンガ',
          name: 'brick',
          category: 'resource',
          electricity: '-2',
        },
      ]),
      categories: toCsv(CATEGORY_COLUMNS, [
        { id: 'weapon', name_JP: '武器', name: 'Weapon' },
        {
          id: 'sword',
          name_JP: '剣',
          name: 'Sword',
          _parent: 'weapon',
          slot: 'hand',
          skill: 'weaponSword',
        },
        { id: 'food', name_JP: '食べ物', name: 'Food' },
        { id: 'misc', name_JP: '雑貨', name: 'Misc' },
        { id: 'resource', name_JP: '資源', name: 'Resource' },
      ]),
      materials: toCsv(MATERIAL_COLUMNS, [
        { id: '1', alias: 'iron', name_JP: '鉄', name: 'iron', hardness: '56' },
        { id: '2', alias: 'wood', name_JP: '木', name: 'wood', hardness: '10' },
        {
          id: '3',
          alias: 'fruit',
          name_JP: '果実',
          name: 'fruit',
          hardness: '1',
        },
      ]),
      elements: toCsv(ELEMENT_COLUMNS, [
        { id: '10', alias: 'nutrition', name_JP: '栄養', name: 'Nutrition' },
        { id: '50', alias: 'eleFire', name_JP: '火', name: 'Fire' },
        { id: '51', alias: 'critical', name_JP: '会心', name: 'Critical' },
        { id: '11', alias: 'STR', name_JP: '筋力', name: 'Strength' },
        { id: '12', alias: 'END', name_JP: '耐久', name: 'Endurance' },
        { id: '132', alias: 'tactics', name_JP: '戦術', name: 'Tactics' },
        { id: '200', alias: 'hand', name_JP: '手', name: 'Hand' },
        { id: '201', alias: 'weaponSword', name_JP: '剣術', name: 'Sword' },
      ]),
    },
    {}
  );
  data = thingListData(VERSION, 'en');
  plainRows = data.rows.map((row) => thingGridRow(row));
  fullRows = data.rows.map((row) =>
    thingGridRow(row, thingExtraOf(VERSION, row.id, data.rawColumns))
  );
});

const matching = (
  state: Partial<ThingSearchState>,
  rows: ThingGridRow[] = plainRows
): string[] =>
  rows
    .filter(createThingMatcher({ ...emptyThingSearchState(), ...state }))
    .map((row) => row.id);

const advanced = (
  ...conditions: ReturnType<typeof createNewCondition>[]
): AdvancedSearchState => ({ enabled: true, logic: 'AND', conditions });

describe('thingGridRow', () => {
  const row = (id: string) => plainRows.find((r) => r.id === id)!;

  it('has the numbers of the basic info', () => {
    expect(row('blade').values).toMatchObject({
      level: 10,
      value: 300,
      quality: 0,
      dmg: 6.5,
      hit: 2,
      dv: 1,
      pv: 2,
      penetration: 15,
      hardness: 56,
      nutrition: null,
    });
  });

  it('has null, not 0, for the stats of a non-equipment', () => {
    expect(row('apple').values).toMatchObject({
      dmg: null,
      hit: null,
      dv: null,
      pv: null,
      penetration: null,
    });
  });

  it('has null for a hardness or a nutrition that the thing lacks', () => {
    expect(row('brick').values).toMatchObject({
      hardness: null,
      nutrition: null,
      electricity: -2,
    });
    expect(row('apple').values.nutrition).toBe(30);
  });

  it('leaves the enchantments and the raw cells out until the extras come', () => {
    expect(Object.keys(row('blade').values).some((k) => k.includes('.'))).toBe(
      false
    );
  });

  it('adds the enchantment values and the raw cells of the extras', () => {
    const full = fullRows.find((r) => r.id === 'blade')!;
    expect(full.values['ench.eleFire']).toBe(20);
    expect(full.values['ench.critical']).toBe(10);
    expect(full.values['ench.nutrition']).toBeUndefined();
    expect(full.values['raw.memo']).toBe('a');
    expect(full.values['raw.value']).toBe(300);
  });

  it('reads an element without a value as 1', () => {
    const apple = fullRows.find((r) => r.id === 'apple')!;
    expect(apple.values['ench.eleFire']).toBe(1);
  });
});

describe('createThingMatcher', () => {
  it('matches everything for an empty state', () => {
    expect(matching({})).toHaveLength(5);
  });

  it('matches the name in either language', () => {
    expect(matching({ query: 'りんご' })).toEqual(['apple']);
    expect(matching({ query: 'APPLE' })).toEqual(['apple']);
  });

  it('matches the descendants of a selected category', () => {
    expect(matching({ categories: ['weapon'] })).toEqual([
      'blade',
      'plain_blade',
    ]);
    expect(matching({ categories: ['food', 'misc'] })).toEqual([
      'apple',
      'amulet',
    ]);
  });

  it('requires every selected enchantment', () => {
    expect(matching({ enchants: ['eleFire'] })).toEqual(['blade', 'apple']);
    expect(matching({ enchants: ['eleFire', 'critical'] })).toEqual(['blade']);
    expect(matching({ enchants: ['eleFire', 'nutrition'] })).toEqual(['apple']);
  });

  it('matches one of the selected materials', () => {
    expect(matching({ materials: ['iron'] })).toEqual(['blade']);
    expect(matching({ materials: ['iron', 'wood'] })).toEqual([
      'blade',
      'plain_blade',
    ]);
  });

  it('requires every selected flag', () => {
    expect(matching({ flags: ['noShop'] })).toEqual(['plain_blade', 'amulet']);
    expect(matching({ flags: ['noShop', 'addedTraits'] })).toEqual(['amulet']);
    expect(matching({ flags: ['noWish', 'noShop'] })).toEqual([]);
  });

  it('combines the filters with AND', () => {
    expect(
      matching({ categories: ['weapon'], flags: ['noShop'], query: 'plain' })
    ).toEqual(['plain_blade']);
  });

  it('does not match a number condition on a null value', () => {
    // A non-equipment has no DMG, so "DMG <= 100" and "DMG = 0" skip it.
    expect(
      matching({ advanced: advanced(createNewCondition('dmg', '<=', 100)) })
    ).toEqual(['blade', 'plain_blade']);
    expect(
      matching({ advanced: advanced(createNewCondition('dmg', '=', 0)) })
    ).toEqual([]);
  });

  it('finds the things that lack a value with empty', () => {
    expect(
      matching({ advanced: advanced(createNewCondition('dmg', 'empty', '')) })
    ).toEqual(['apple', 'amulet', 'brick']);
  });

  it('does not match an enchantment value of a thing without the enchantment', () => {
    const state = {
      advanced: advanced(createNewCondition('ench.critical', '<=', 100)),
    };
    expect(matching(state, fullRows)).toEqual(['blade', 'amulet']);
    expect(
      matching(
        { advanced: advanced(createNewCondition('ench.critical', '<', 0)) },
        fullRows
      )
    ).toEqual(['amulet']);
  });

  it('searches the raw cells', () => {
    expect(
      matching(
        {
          advanced: advanced(createNewCondition('raw.memo', 'equals', 'a')),
        },
        fullRows
      )
    ).toEqual(['blade']);
    expect(
      matching(
        { advanced: advanced(createNewCondition('raw.LV', '>=', 5)) },
        fullRows
      )
    ).toEqual(['blade', 'amulet']);
  });
});

describe('thingFieldInfoList', () => {
  const fields = () => thingFieldInfoList('en', resources.en, data);
  const field = (key: string) => fields().find((f) => f.key === key);

  it('groups the fields into the basic info, the enchantments and the raw data', () => {
    expect(field('level')).toMatchObject({
      type: 'number',
      category: 'keyInfo',
    });
    expect(field('ench.eleFire')).toMatchObject({
      displayName: 'Fire',
      nameJa: '火',
      type: 'number',
      category: 'enchants',
    });
    expect(field('raw.memo')).toMatchObject({
      type: 'string',
      category: 'raw',
    });
    expect(field('raw.LV')?.type).toBe('number');
  });

  it('has no field for the separator column', () => {
    expect(fields().some((f) => f.key === 'raw.***')).toBe(false);
  });

  it('names the stat fields after the langGeneral labels', () => {
    expect(field('dmg')?.displayName).toBe(data.statLabels.dmg);
    expect(field('nutrition')?.displayName).toBe('Nutrition');
  });
});

describe('searchStateFromParams / searchParamsOf', () => {
  const validity = () =>
    thingSearchValidity(data, thingFieldInfoList('en', resources.en, data));
  const parse = (query: string) =>
    searchStateFromParams(new URLSearchParams(query), validity());

  it('reads every parameter', () => {
    const state = parse(
      'q=blade&cat=weapon,food&ench=eleFire&mat=iron,wood&flags=noShop,addedTraits'
    );
    expect(state).toMatchObject({
      query: 'blade',
      categories: ['weapon', 'food'],
      enchants: ['eleFire'],
      materials: ['iron', 'wood'],
      flags: ['noShop', 'addedTraits'],
    });
  });

  it('ignores an id the list does not have and repeated ids', () => {
    const state = parse(
      'cat=weapon,nope,weapon&ench=nope&mat=,gold&flags=noShop,bogus'
    );
    expect(state).toMatchObject({
      categories: ['weapon'],
      enchants: [],
      materials: [],
      flags: ['noShop'],
    });
  });

  it('writes the parameters it reads back', () => {
    const query = 'q=blade&cat=weapon&ench=eleFire&mat=iron&flags=noShop';
    expect(searchParamsOf(parse(query)).toString()).toBe(query);
  });

  it('writes no parameter for an empty state', () => {
    expect(searchParamsOf(emptyThingSearchState()).toString()).toBe('');
  });

  it('roundtrips the advanced search', () => {
    const adv = serializeAdvancedSearch(
      advanced(
        createNewCondition('level', '>=', 5),
        createNewCondition('ench.eleFire', 'between', [1, 30])
      )
    );
    const state = parse(`adv=${encodeURIComponent(adv)}`);
    expect(state.advanced.conditions).toHaveLength(2);
    expect(searchParamsOf(state).get('adv')).toBe(adv);
  });

  it('does not write the empty condition that the panel starts with', () => {
    expect(
      searchParamsOf({
        ...emptyThingSearchState(),
        query: 'a',
      }).toString()
    ).toBe('q=a');
  });

  it('ignores a condition on an unknown field, so that it filters nothing', () => {
    const adv = serializeAdvancedSearch(
      advanced(createNewCondition('ench.nope', '>=', 1))
    );
    const state = parse(`adv=${encodeURIComponent(adv)}`);
    const condition = state.advanced.conditions[0];
    expect(isConditionGroup(condition)).toBe(false);
    expect(condition).toMatchObject({ field: '' });
    expect(matching({ advanced: state.advanced })).toHaveLength(5);
  });
});

describe('needsThingExtras', () => {
  const state = (patch: Partial<ThingSearchState>) => ({
    ...emptyThingSearchState(),
    ...patch,
  });

  it('is false for the filters and the basic fields', () => {
    expect(needsThingExtras(emptyThingSearchState(), ['basic'])).toBe(false);
    expect(
      needsThingExtras(
        state({
          categories: ['weapon'],
          flags: ['noShop'],
          advanced: advanced(createNewCondition('dmg', '>=', 1)),
        }),
        ['basic']
      )
    ).toBe(false);
  });

  it('is true when no preset is selected, because the raw columns show then', () => {
    expect(needsThingExtras(emptyThingSearchState(), [])).toBe(true);
  });

  it('is true for a selected enchantment, the raw preset or a field of the extras', () => {
    expect(needsThingExtras(state({ enchants: ['eleFire'] }), [])).toBe(true);
    expect(needsThingExtras(emptyThingSearchState(), ['basic', 'raw'])).toBe(
      true
    );
    expect(
      needsThingExtras(
        state({
          advanced: advanced(createNewCondition('ench.eleFire', '>', 1)),
        }),
        ['basic']
      )
    ).toBe(true);
    expect(
      needsThingExtras(
        state({ advanced: advanced(createNewCondition('raw.memo', 'empty')) }),
        ['basic']
      )
    ).toBe(true);
  });
});

describe('thingColumnVisibility', () => {
  const columns = [
    'name',
    'category',
    'hasRecipe',
    'enchants',
    'slot',
    'skill',
    'dmg',
    'penetration',
    'nutrition',
    'food.STR',
    'quality',
    'ench.eleFire',
    'filter_ench_critical',
    'raw.memo',
  ];
  const visible = (
    presets: Parameters<typeof thingColumnVisibility>[1]['presets'],
    advancedFields: string[] = []
  ) =>
    Object.entries(
      thingColumnVisibility(columns, {
        presets,
        advancedFields: new Set(advancedFields),
      })
    )
      .filter(([, shown]) => shown)
      .map(([column]) => column);

  it('shows the basic columns and the chosen enchantments for the basic preset', () => {
    expect(visible(['basic'])).toEqual([
      'name',
      'category',
      'hasRecipe',
      'enchants',
      'filter_ench_critical',
    ]);
  });

  it('shows the equipment columns for the equipment preset', () => {
    expect(visible(['equipment'])).toEqual([
      'name',
      'slot',
      'skill',
      'dmg',
      'penetration',
      'filter_ench_critical',
    ]);
  });

  it('shows the food columns for the food preset', () => {
    expect(visible(['food'])).toEqual([
      'name',
      'nutrition',
      'food.STR',
      'filter_ench_critical',
    ]);
  });

  it('shows the raw columns for the raw preset', () => {
    expect(visible(['raw'])).toEqual([
      'name',
      'filter_ench_critical',
      'raw.memo',
    ]);
  });

  it('adds the columns of every selected preset', () => {
    expect(visible(['basic', 'equipment'])).toEqual([
      'name',
      'category',
      'hasRecipe',
      'enchants',
      'slot',
      'skill',
      'dmg',
      'penetration',
      'filter_ench_critical',
    ]);
  });

  it('shows the columns of every preset when no preset is selected', () => {
    expect(visible([])).toEqual([
      'name',
      'category',
      'hasRecipe',
      'enchants',
      'slot',
      'skill',
      'dmg',
      'penetration',
      'nutrition',
      'food.STR',
      'filter_ench_critical',
      'raw.memo',
    ]);
  });

  it('adds the fields of the advanced search', () => {
    expect(visible(['basic'], ['quality', 'ench.eleFire', 'dmg'])).toEqual([
      'name',
      'category',
      'hasRecipe',
      'enchants',
      'dmg',
      'quality',
      'ench.eleFire',
      'filter_ench_critical',
    ]);
  });
});

describe('defaultThingPresets', () => {
  it('is the basic and equipment presets under weapon or armor', () => {
    expect(defaultThingPresets(['weapon', 'melee', 'dagger'])).toEqual([
      'basic',
      'equipment',
    ]);
    expect(defaultThingPresets(['armor'])).toEqual(['basic', 'equipment']);
    expect(defaultThingPresets(['armor', 'shield'])).toEqual([
      'basic',
      'equipment',
    ]);
  });

  it('is the basic and food presets under food or drink', () => {
    expect(defaultThingPresets(['food', 'meal'])).toEqual(['basic', 'food']);
    expect(defaultThingPresets(['drink'])).toEqual(['basic', 'food']);
  });

  it('is the basic preset alone for anything else', () => {
    expect(defaultThingPresets(['furniture', 'weapon_rack'])).toEqual([
      'basic',
    ]);
    expect(defaultThingPresets([])).toEqual(['basic']);
  });
});

describe('the equipment and food values of a row', () => {
  const row = (id: string) => plainRows.find((r) => r.id === id)!;

  it('has the keys of the slot and the skill pair of an equipment, left out for others', () => {
    expect(row('blade')).toMatchObject({
      slotKey: 'hand',
      skillKey: 'weaponSword/tactics',
    });
    expect(row('apple').slotKey).toBeUndefined();
    expect(row('apple').skillKey).toBeUndefined();
  });

  it('names the slots and the skill pairs in both languages', () => {
    expect(data.slotOptions).toEqual([
      { key: 'hand', displayName: 'Hand', nameJa: '手', nameEn: 'Hand' },
    ]);
    expect(data.skillOptions).toEqual([
      {
        key: 'weaponSword/tactics',
        displayName: 'Sword / Tactics',
        nameJa: '剣術 / 戦術',
        nameEn: 'Sword / Tactics',
      },
    ]);
  });

  it('has the values of the primary attributes of a food or a drink', () => {
    expect(row('apple').attributes).toEqual({ STR: 4, END: -2 });
  });

  it('leaves the attributes of anything else out, such as a bonus on an equipment', () => {
    expect(row('blade').enchantAliases).toContain('STR');
    expect(row('blade').attributes).toBeUndefined();
  });

  it('names the primary attributes in the page language', () => {
    expect(data.attributeNames).toEqual([
      { alias: 'STR', name: 'Strength', nameJa: '筋力', nameEn: 'Strength' },
      { alias: 'END', name: 'Endurance', nameJa: '耐久', nameEn: 'Endurance' },
    ]);
  });
});

describe('the search by the initial placement', () => {
  const PLACEMENT_VERSION = 'test-thing-search-placement';
  let placementData: ThingListData;
  let rows: ThingGridRow[];

  beforeAll(() => {
    registerVersionData(
      PLACEMENT_VERSION,
      {
        things: toCsv(THING_COLUMNS, [
          { id: 'placed', category: 'misc' },
          { id: 'unplaced', category: 'misc', tag: 'noShop' },
          { id: 'block', category: 'misc' },
        ]),
        categories: toCsv(CATEGORY_COLUMNS, [{ id: 'misc' }]),
        materials: toCsv(MATERIAL_COLUMNS, []),
        elements: toCsv(ELEMENT_COLUMNS, []),
        blocks: toCsv(
          ['id', 'idThing', 'factory', 'components', 'category'],
          [
            {
              id: '1',
              idThing: 'block',
              factory: 'self',
              components: 'unplaced',
              category: 'misc',
            },
          ]
        ),
        zones: toCsv(['id', 'name_JP', 'name', 'tag'], [{ id: 'kapul' }]),
        zoneThings: toCsv(
          ['zone', 'lv', 'festival', 'thing', 'material', 'hidden', 'count'],
          [
            {
              zone: 'kapul',
              lv: '0',
              festival: '0',
              thing: 'placed',
              hidden: '0',
              count: '1',
            },
          ]
        ),
      },
      {}
    );
    placementData = thingListData(PLACEMENT_VERSION, 'en');
    rows = placementData.rows.map((row) => thingGridRow(row));
  });

  const fieldsOf = (list: ThingListData) =>
    thingFieldInfoList('en', resources.en, list);
  const stateOf = (query: string, list: ThingListData) =>
    searchStateFromParams(
      new URLSearchParams(query),
      thingSearchValidity(list, fieldsOf(list))
    );

  it('offers the features only to a version with the zone tables', () => {
    const keys = (hasPlacementData: boolean) =>
      thingFlagOptions('en', hasPlacementData).map((o) => o.key);
    expect(keys(true)).toEqual([...keys(false), 'placed', 'notPlaced']);
    expect(
      thingFlagOptions('ja', true)
        .slice(-2)
        .map((o) => [o.displayName, o.nameEn])
    ).toEqual([
      ['初期配置あり', 'Has initial placement'],
      ['初期配置なし', 'No initial placement'],
    ]);
  });

  it('filters by the feature, leaving tiles out of both', () => {
    expect(matching({ flags: ['placed'] }, rows)).toEqual(['placed']);
    expect(matching({ flags: ['notPlaced'] }, rows)).toEqual(['unplaced']);
    expect(matching({ flags: ['notPlaced', 'noShop'] }, rows)).toEqual([
      'unplaced',
    ]);
    expect(matching({ flags: ['placed', 'noShop'] }, rows)).toEqual([]);
  });

  it('reads the features from the URL and writes them back', () => {
    const state = stateOf('flags=placed,notPlaced', placementData);
    expect(state.flags).toEqual(['placed', 'notPlaced']);
    expect(searchParamsOf(state).get('flags')).toBe('placed,notPlaced');
  });

  it('ignores them in a version without the zone tables', () => {
    expect(stateOf('flags=placed,noShop,notPlaced', data).flags).toEqual([
      'noShop',
    ]);
  });

  it('has a field with the two options, evaluated on the rows', () => {
    const field = fieldsOf(placementData).find((f) => f.key === 'placement')!;
    expect(field).toMatchObject({
      displayName: 'Initial placement',
      type: 'string',
      category: 'keyInfo',
    });
    expect(field.options!.map((o) => [o.key, o.displayName])).toEqual([
      ['yes', 'Yes'],
      ['no', 'No'],
    ]);
    const by = (operator: 'equals' | 'empty', value: string) =>
      matching(
        {
          advanced: advanced({
            ...createNewCondition(),
            field: 'placement',
            operator,
            value,
          }),
        },
        rows
      );
    expect(by('equals', 'yes')).toEqual(['placed']);
    expect(by('equals', 'no')).toEqual(['unplaced']);
    expect(by('empty', '')).toEqual(['b1']);
  });

  it('compares every field with options as a whole value', () => {
    const withOptions = fieldsOf(placementData).filter(
      (field) => field.options
    );
    expect(new Set(withOptions.map((field) => field.key))).toEqual(
      CHOICE_FIELDS
    );
    expect(withOptions.every((field) => field.keyedById)).toBe(true);
  });

  it('has no field in a version without the zone tables', () => {
    expect(fieldsOf(data).map((f) => f.key)).not.toContain('placement');
  });
});

describe('thingFlagOptions', () => {
  it('names a flag in both languages and keys it by the flag', () => {
    const options = thingFlagOptions('en', false);
    expect(options.map((o) => o.key)).toEqual([
      'noWish',
      'noShop',
      'soldExotic',
      'soldDrug',
      'godArtifact',
      'addedTraits',
    ]);
    expect(options[0]).toEqual({
      key: 'noWish',
      displayName: 'No wish',
      nameJa: '願い不可',
      nameEn: 'No wish',
    });
    expect(thingFlagOptions('ja', false)[1].displayName).toBe('店売りなし');
  });
});

describe('the search by the columns of the list', () => {
  const CHOICE_VERSION = 'test-thing-search-choices';
  let list: ThingListData;
  let rows: ThingGridRow[];

  beforeAll(() => {
    registerVersionData(
      CHOICE_VERSION,
      {
        things: toCsv(THING_COLUMNS, [
          {
            id: 'bun',
            name_JP: 'パン',
            name: 'bun',
            category: 'meal',
            defMat: 'silk',
          },
          {
            id: 'omelet',
            name_JP: 'オムレツ',
            name: 'omelet',
            category: 'meal_egg',
            defMat: 'spidersilk',
            elements: 'eleFire/3',
          },
          {
            id: 'block',
            name_JP: 'ブロック',
            name: 'block',
            category: 'meal',
          },
        ]),
        categories: toCsv(CATEGORY_COLUMNS, [
          { id: 'food', name_JP: '食べ物', name: 'Food' },
          { id: 'meal', name_JP: '料理', name: 'Meal', _parent: 'food' },
          { id: 'meal_egg', name_JP: '卵料理', name: 'Egg', _parent: 'meal' },
        ]),
        materials: toCsv(MATERIAL_COLUMNS, [
          { id: '1', alias: 'silk', name_JP: '絹', name: 'silk' },
          { id: '2', alias: 'spidersilk', name_JP: '蜘蛛糸', name: 'web' },
        ]),
        elements: toCsv(ELEMENT_COLUMNS, [
          { id: '50', alias: 'eleFire', name_JP: '火', name: 'Fire' },
          { id: '11', alias: 'STR', name_JP: '筋力', name: 'Strength' },
        ]),
        blocks: toCsv(
          ['id', 'idThing', 'factory', 'components', 'category'],
          [
            {
              id: '1',
              idThing: 'block',
              factory: 'self',
              components: 'bun',
              category: 'meal',
            },
          ]
        ),
      },
      {}
    );
    list = thingListData(CHOICE_VERSION, 'en');
    rows = list.rows.map((row) => thingGridRow(row));
  });

  const fields = () => thingFieldInfoList('en', resources.en, list);
  const field = (key: string) => fields().find((f) => f.key === key)!;
  const by = (
    key: string,
    operator: Parameters<typeof createNewCondition>[1],
    value = ''
  ) =>
    matching(
      { advanced: advanced(createNewCondition(key, operator, value)) },
      rows
    );

  it('has a field for every column of the presets', () => {
    const keys = new Set(
      thingFieldInfoList('en', resources.en, data).map((f) => f.key)
    );
    const attributes = data.attributeNames.map(({ alias }) => alias);
    const columns = Object.values(PRESET_COLUMNS)
      .flat()
      .flatMap((column) => {
        if (!column.startsWith('food.')) return [column];
        const alias = column.slice('food.'.length);
        return attributes.includes(alias) ? [`ench.${alias}`] : [];
      });
    expect(columns.filter((column) => !keys.has(column))).toEqual([]);
  });

  it('orders the basic fields as the columns', () => {
    expect(
      fields()
        .filter((f) => f.category === 'keyInfo')
        .map((f) => f.key)
    ).toEqual([
      'name',
      'category',
      'weight',
      'materialName',
      'value',
      'level',
      'chance',
      'hasRecipe',
      'slot',
      'skill',
      'dmg',
      'hit',
      'dv',
      'pv',
      'penetration',
      'nutrition',
      'enchants',
      'quality',
      'hardness',
      'electricity',
    ]);
  });

  it('searches the name of the page language', () => {
    expect(by('name', 'contains', 'ome')).toEqual(['omelet']);
    expect(by('name', 'contains', 'オム')).toEqual([]);
  });

  it('searches the text of the enchantments', () => {
    expect(by('enchants', 'contains', 'fire')).toEqual(['omelet']);
    expect(by('enchants', 'empty')).toEqual(['bun', 'b1']);
  });

  it('offers the categories of the rows by their paths', () => {
    expect(field('category').options).toEqual([
      {
        key: 'meal',
        displayName: 'Food > Meal',
        nameJa: '食べ物 > 料理',
        nameEn: 'Food > Meal',
      },
      {
        key: 'meal_egg',
        displayName: 'Food > Meal > Egg',
        nameJa: '食べ物 > 料理 > 卵料理',
        nameEn: 'Food > Meal > Egg',
      },
    ]);
  });

  it('offers the category of a category page', () => {
    const page = thingListData(CHOICE_VERSION, 'en', 'meal');
    const options = thingFieldInfoList('en', resources.en, page).find(
      (f) => f.key === 'category'
    )!.options!;
    expect(options.map((o) => o.key)).toEqual(['meal', 'meal_egg']);
    expect(options[0].nameJa).toBe('食べ物 > 料理');
  });

  // The operator starts as "contains" when a field is chosen.
  it('matches a choice as a whole, whatever the string operator', () => {
    for (const operator of [
      'contains',
      'equals',
      'starts_with',
      'ends_with',
    ] as const) {
      expect(by('category', operator, 'meal')).toEqual(['bun', 'b1']);
      expect(by('materialName', operator, 'silk')).toEqual(['bun']);
    }
    expect(by('category', 'not_contains', 'meal')).toEqual(['omelet']);
    expect(by('materialName', 'not_equals', 'silk')).toEqual(['omelet']);
  });

  it('offers the materials by their aliases and leaves the rest empty', () => {
    expect(field('materialName').options).toBe(list.materialOptions);
    expect(by('materialName', 'empty')).toEqual(['b1']);
  });

  it('searches whether a recipe makes the thing', () => {
    expect(field('hasRecipe').options!.map((o) => o.displayName)).toEqual([
      resources.en.thing.hasRecipeYes,
      resources.en.thing.hasRecipeNo,
    ]);
    expect(by('hasRecipe', 'equals', 'yes')).toEqual(['b1']);
    expect(by('hasRecipe', 'equals', 'no')).toEqual(['bun', 'omelet']);
  });

  it('searches the slot and the skill pair by their keys', () => {
    const equipment = advanced(
      createNewCondition('slot', 'equals', 'hand'),
      createNewCondition('skill', 'equals', 'weaponSword/tactics')
    );
    expect(matching({ advanced: equipment })).toEqual(['blade', 'plain_blade']);
  });

  it('has a field for an attribute column that no row has a value of', () => {
    expect(field('ench.STR')).toMatchObject({
      displayName: 'Strength',
      nameJa: '筋力',
      nameEn: 'Strength',
      category: 'enchants',
    });
  });
});
