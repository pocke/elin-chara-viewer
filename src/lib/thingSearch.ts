import {
  AdvancedSearchState,
  createEmptyAdvancedSearchState,
  extractSelectedFields,
  FieldInfo,
  FieldOption,
  isConditionGroup,
  SearchConditionOrGroup,
} from './advancedSearchTypes';
import {
  deserializeAdvancedSearch,
  evaluateAdvancedSearch,
  serializeAdvancedSearch,
} from './advancedSearchUtils';
import { PRIMARY_ATTRIBUTE_ALIASES } from './models/element';
import { EQUIPMENT_CATEGORY_IDS, FOOD_CATEGORY_IDS } from './thingCategories';
import { resources, toLanguage, Translations } from './i18n-resources';
import { normalizeForSearch } from './searchUtils';
import {
  thingCategoryOptions,
  ThingExtra,
  ThingFlag,
  ThingListData,
  ThingListRow,
} from './thingPage';

export const THING_FLAGS: readonly ThingFlag[] = [
  'noWish',
  'noShop',
  'soldExotic',
  'soldDrug',
  'godArtifact',
  'addedTraits',
];

// Judged by hasPlacement of a row instead of its flags, which the chips of the
// detail share.
const PLACEMENT_FLAGS = ['placed', 'notPlaced'] as const;

export type ThingFilterFlag = ThingFlag | (typeof PLACEMENT_FLAGS)[number];

const filterFlags = (hasPlacementData: boolean): ThingFilterFlag[] => [
  ...THING_FLAGS,
  ...(hasPlacementData ? PLACEMENT_FLAGS : []),
];

export const isThingFilterFlag = (value: string): value is ThingFilterFlag =>
  filterFlags(true).some((flag) => flag === value);

const flagLabel = (flag: ThingFilterFlag, language: string): string => {
  const t = resources[toLanguage(language)].thing;
  const labels: Record<ThingFilterFlag, string> = {
    noWish: t.chipNoWish,
    noShop: t.chipNoShop,
    soldExotic: t.chipSoldExotic,
    soldDrug: t.chipSoldDrug,
    godArtifact: t.chipGodArtifact,
    addedTraits: t.flagAddedTraits,
    placed: t.flagPlaced,
    notPlaced: t.flagNotPlaced,
  };
  return labels[flag];
};

/** The options of the feature filter. The key is the flag. */
export const thingFlagOptions = (
  language: string,
  hasPlacementData: boolean
): FieldOption[] =>
  filterFlags(hasPlacementData).map((flag) => ({
    key: flag,
    displayName: flagLabel(flag, language),
    nameJa: flagLabel(flag, 'ja'),
    nameEn: flagLabel(flag, 'en'),
  }));

export interface ThingSearchState {
  query: string;
  categories: string[];
  // Every selected enchantment must be on the thing.
  enchants: string[];
  // The standard material must be one of them.
  materials: string[];
  // Every selected flag must be on the thing.
  flags: ThingFilterFlag[];
  advanced: AdvancedSearchState;
}

export const emptyThingSearchState = (): ThingSearchState => ({
  query: '',
  categories: [],
  enchants: [],
  materials: [],
  flags: [],
  advanced: createEmptyAdvancedSearchState(),
});

/** What the URL parameters may refer to; anything else is ignored. */
export interface ThingSearchValidity {
  categories: ReadonlySet<string>;
  enchants: ReadonlySet<string>;
  materials: ReadonlySet<string>;
  flags: ReadonlySet<string>;
  fields: ReadonlySet<string>;
}

export const thingSearchValidity = (
  data: Pick<
    ThingListData,
    'categories' | 'enchantOptions' | 'materialOptions' | 'hasPlacementData'
  >,
  fields: FieldInfo[]
): ThingSearchValidity => ({
  categories: new Set(data.categories.map((category) => category.id)),
  enchants: new Set(data.enchantOptions.map((option) => option.key)),
  materials: new Set(data.materialOptions.map((option) => option.key)),
  flags: new Set(filterFlags(data.hasPlacementData)),
  fields: new Set(fields.map((field) => field.key)),
});

const knownIds = <T extends string>(
  param: string | null,
  valid: ReadonlySet<string>
): T[] =>
  [
    ...new Set(
      (param?.split(',') ?? []).filter((id) => id !== '' && valid.has(id))
    ),
  ] as T[];

const pruneConditions = (
  conditions: SearchConditionOrGroup[],
  fields: ReadonlySet<string>
): SearchConditionOrGroup[] =>
  conditions.map((condition) =>
    isConditionGroup(condition)
      ? {
          ...condition,
          conditions: pruneConditions(condition.conditions, fields),
        }
      : fields.has(condition.field)
        ? condition
        : { ...condition, field: '' }
  );

/** Clears the field of a condition that names a field the list does not have. */
export const pruneAdvancedSearch = (
  state: AdvancedSearchState,
  fields: ReadonlySet<string>
): AdvancedSearchState => ({
  ...state,
  conditions: pruneConditions(state.conditions, fields),
});

export const searchStateFromParams = (
  params: URLSearchParams,
  validity: ThingSearchValidity
): ThingSearchState => {
  const advanced = deserializeAdvancedSearch(params.get('adv') ?? '');
  return {
    query: params.get('q') ?? '',
    categories: knownIds(params.get('cat'), validity.categories),
    enchants: knownIds(params.get('ench'), validity.enchants),
    materials: knownIds(params.get('mat'), validity.materials),
    flags: knownIds<ThingFilterFlag>(params.get('flags'), validity.flags),
    advanced: advanced
      ? pruneAdvancedSearch(advanced, validity.fields)
      : createEmptyAdvancedSearchState(),
  };
};

export const searchParamsOf = (state: ThingSearchState): URLSearchParams => {
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.categories.length > 0)
    params.set('cat', state.categories.join(','));
  if (state.enchants.length > 0) params.set('ench', state.enchants.join(','));
  if (state.materials.length > 0) params.set('mat', state.materials.join(','));
  if (state.flags.length > 0) params.set('flags', state.flags.join(','));
  if (extractSelectedFields(state.advanced).size > 0) {
    params.set('adv', serializeAdvancedSearch(state.advanced));
  }
  return params;
};

const ENCHANT_FIELD_PREFIX = 'ench.';
const RAW_FIELD_PREFIX = 'raw.';

export const foodColumnKey = (alias: string): string => `food.${alias}`;

export const enchantFieldKey = (alias: string): string =>
  `${ENCHANT_FIELD_PREFIX}${alias}`;
export const rawFieldKey = (column: string): string =>
  `${RAW_FIELD_PREFIX}${column}`;

/** Whether the values of the field are left out of the rows until loaded. */
export const isExtraField = (field: string): boolean =>
  field.startsWith(ENCHANT_FIELD_PREFIX) || field.startsWith(RAW_FIELD_PREFIX);

export type ThingColumnPreset = 'basic' | 'equipment' | 'food' | 'raw';

/** Whether the grid needs the values that are not in the rows. */
export const needsThingExtras = (
  state: ThingSearchState,
  presets: ThingColumnPreset[]
): boolean =>
  state.enchants.length > 0 ||
  presets.length === 0 ||
  presets.includes('raw') ||
  [...extractSelectedFields(state.advanced)].some(isExtraField);

export interface ThingGridRow extends ThingListRow {
  // The values the advanced search and the optional columns read; a thing
  // that lacks a value has null there.
  values: Record<string, string | number | null>;
}

export const thingGridRow = (
  row: ThingListRow,
  extra?: ThingExtra
): ThingGridRow => {
  const values: ThingGridRow['values'] = {
    name: row.sortName,
    category: row.categoryId,
    weight: row.weight ?? null,
    materialName: row.materialAlias || null,
    value: row.value ?? null,
    level: row.level,
    chance: row.chance ?? null,
    hasRecipe: yesNo(row.hasRecipe),
    slot: row.slotKey ?? null,
    skill: row.skillKey ?? null,
    enchants: row.enchants || null,
    quality: row.quality ?? null,
    dmg: row.stats?.dmgAverage ?? null,
    hit: row.stats?.hit ?? null,
    dv: row.stats?.dv ?? null,
    pv: row.stats?.pv ?? null,
    penetration: row.stats?.penetration ?? null,
    nutrition: row.nutrition,
    hardness: row.hardness,
    electricity: row.electricity ?? null,
    placement: row.hasPlacement === undefined ? null : yesNo(row.hasPlacement),
  };
  if (extra) {
    for (const [alias, value] of Object.entries(extra.enchantValues)) {
      values[enchantFieldKey(alias)] = value;
    }
    for (const [column, value] of Object.entries(extra.raw)) {
      values[rawFieldKey(column)] = value;
    }
  }
  return { ...row, values };
};

/** The value of the enchantment on the row; null if the thing lacks it. */
export const enchantValueOf = (
  row: Pick<ThingGridRow, 'values'>,
  alias: string
): number | null => {
  const value = row.values[enchantFieldKey(alias)];
  return typeof value === 'number' ? value : null;
};

const matchesFlag = (row: ThingListRow, flag: ThingFilterFlag): boolean => {
  if (flag === 'placed') return row.hasPlacement === true;
  if (flag === 'notPlaced') return row.hasPlacement === false;
  return row.flags.includes(flag);
};

export const CHOICE_FIELDS: ReadonlySet<string> = new Set([
  'category',
  'materialName',
  'hasRecipe',
  'placement',
  'slot',
  'skill',
]);

const yesNo = (value: boolean): 'yes' | 'no' => (value ? 'yes' : 'no');

/** Builds the predicate of the filters and the advanced search. */
export const createThingMatcher = (
  state: ThingSearchState
): ((row: ThingGridRow) => boolean) => {
  const query = normalizeForSearch(state.query);
  return (row) =>
    (!query || row.search.includes(query)) &&
    (state.categories.length === 0 ||
      row.categoryPath.some((id) => state.categories.includes(id))) &&
    state.enchants.every((alias) => row.enchantAliases.includes(alias)) &&
    (state.materials.length === 0 ||
      state.materials.includes(row.materialAlias)) &&
    state.flags.every((flag) => matchesFlag(row, flag)) &&
    evaluateAdvancedSearch(row.values, state.advanced, {
      nullAsZero: false,
      choiceFields: CHOICE_FIELDS,
    });
};

const yesNoOptions = (
  t: Translations,
  label: (translations: Translations, key: 'yes' | 'no') => string
): FieldOption[] =>
  (['yes', 'no'] as const).map((key) => ({
    key,
    displayName: label(t, key),
    nameJa: label(resources.ja, key),
    nameEn: label(resources.en, key),
  }));

export const thingFieldInfoList = (
  language: string,
  t: Translations,
  data: Pick<
    ThingListData,
    | 'rows'
    | 'categories'
    | 'rootCategory'
    | 'materialOptions'
    | 'slotOptions'
    | 'skillOptions'
    | 'enchantOptions'
    | 'attributeNames'
    | 'rawColumns'
    | 'statLabels'
    | 'nutritionName'
    | 'hasPlacementData'
  >
): FieldInfo[] => {
  const basic = (
    key: string,
    displayName: string,
    type: FieldInfo['type'],
    options?: FieldOption[]
  ): FieldInfo => ({
    key,
    displayName,
    nameJa: key,
    nameEn: key,
    type,
    category: 'keyInfo',
    ...(options && { options, keyedById: true }),
  });
  const number = (key: string, displayName: string) =>
    basic(key, displayName, 'number');
  const text = (key: string, displayName: string) =>
    basic(key, displayName, 'string');
  const choice = (key: string, displayName: string, options: FieldOption[]) =>
    basic(key, displayName, 'string', options);
  const enchant = ({
    key,
    displayName,
    nameJa,
    nameEn,
  }: FieldOption): FieldInfo => ({
    key: enchantFieldKey(key),
    displayName,
    nameJa,
    nameEn,
    type: 'number',
    category: 'enchants',
  });

  // An attribute column shows even when no row has a value of it, as on the
  // page of a category of food.
  const enchantAliases = new Set(data.enchantOptions.map(({ key }) => key));
  const attributeOptions = data.attributeNames
    .filter(({ alias }) => !enchantAliases.has(alias))
    .map(({ alias, name, nameJa, nameEn }) => ({
      key: alias,
      displayName: name,
      nameJa,
      nameEn,
    }));

  return [
    text('name', t.common.name),
    choice('category', t.thing.category, thingCategoryOptions(data)),
    number('weight', t.thing.weight),
    choice('materialName', t.thing.material, data.materialOptions),
    number('value', t.thing.value),
    number('level', t.common.level),
    number('chance', t.thing.chance),
    choice(
      'hasRecipe',
      t.thing.craftingRecipe,
      yesNoOptions(t, ({ thing }, key) =>
        key === 'yes' ? thing.hasRecipeYes : thing.hasRecipeNo
      )
    ),
    ...(data.hasPlacementData
      ? [
          choice(
            'placement',
            t.common.initialPlacement,
            yesNoOptions(t, ({ thing }, key) =>
              key === 'yes' ? thing.hasPlacementYes : thing.hasPlacementNo
            )
          ),
        ]
      : []),
    choice('slot', t.thing.equipSlot, data.slotOptions),
    choice('skill', t.thing.equipSkill, data.skillOptions),
    number('dmg', data.statLabels.dmg),
    number('hit', data.statLabels.hit),
    number('dv', data.statLabels.dv),
    number('pv', data.statLabels.pv),
    number('penetration', data.statLabels.pen),
    number('nutrition', data.nutritionName || 'nutrition'),
    text('enchants', t.thing.enchants),
    number('quality', t.thing.quality),
    number('hardness', t.thing.hardness),
    number('electricity', t.thing.electricity),
    ...[...data.enchantOptions, ...attributeOptions].map(enchant),
    ...data.rawColumns.map(
      ({ name, numeric }): FieldInfo => ({
        key: rawFieldKey(name),
        displayName: rawFieldKey(name),
        nameJa: rawFieldKey(name),
        nameEn: rawFieldKey(name),
        type: numeric ? 'number' : 'string',
        category: 'raw',
      })
    ),
  ];
};

export const PRESET_COLUMNS: Record<
  Exclude<ThingColumnPreset, 'raw'>,
  string[]
> = {
  basic: [
    'name',
    'category',
    'weight',
    'materialName',
    'value',
    'level',
    'chance',
    'hasRecipe',
    'enchants',
  ],
  equipment: ['slot', 'skill', 'dmg', 'hit', 'dv', 'pv', 'penetration'],
  food: ['nutrition', ...PRIMARY_ATTRIBUTE_ALIASES.map(foodColumnKey)],
};

export const ENCHANT_COLUMN_PREFIX = 'filter_ench_';

/**
 * Which of the columns to show. With no preset selected every column of the
 * presets is shown.
 */
export const thingColumnVisibility = (
  columns: string[],
  {
    presets,
    advancedFields,
  }: {
    presets: ThingColumnPreset[];
    advancedFields: ReadonlySet<string>;
  }
): Record<string, boolean> => {
  const model: Record<string, boolean> = {};
  for (const column of columns) {
    const inPreset = (preset: ThingColumnPreset) =>
      preset === 'raw'
        ? column.startsWith(RAW_FIELD_PREFIX)
        : PRESET_COLUMNS[preset].includes(column);
    const inAnyPreset = (['basic', 'equipment', 'food', 'raw'] as const).some(
      inPreset
    );
    model[column] =
      column === 'name' ||
      column.startsWith(ENCHANT_COLUMN_PREFIX) ||
      advancedFields.has(column) ||
      (presets.length === 0 ? inAnyPreset : presets.some(inPreset));
  }
  return model;
};

/** The presets a category page starts with; the ids are the category and its ancestors. */
export const defaultThingPresets = (
  categoryIds: string[]
): ThingColumnPreset[] => {
  const under = (ids: string[]) => categoryIds.some((id) => ids.includes(id));
  if (under(EQUIPMENT_CATEGORY_IDS)) return ['basic', 'equipment'];
  if (under(FOOD_CATEGORY_IDS)) return ['basic', 'food'];
  return ['basic'];
};
