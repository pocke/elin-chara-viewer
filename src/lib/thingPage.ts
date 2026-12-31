import { FieldOption } from './advancedSearchTypes';
import { all, GameVersion } from './db';
import {
  Element,
  elementByAlias,
  elementById,
  PRIMARY_ATTRIBUTE_ALIASES,
} from './models/element';
import {
  allThings,
  averageDamage,
  CategoryRow,
  CategorySchema,
  Enchant,
  categoryById,
  categoryChain,
  categoryName,
  categoryPathLabel,
  categoryPathNames,
  derivedThingsOf,
  formatDamage,
  formatEnchant,
  formatWeight,
  isCategoryDescendantOf,
  isEquipment,
  isRangedWeapon,
  langGeneralText,
  materialByAlias,
  materialName,
  parseBaseStats,
  penetrationOf,
  parseCraftBonuses,
  parseEnchants,
  thingById,
  thingDetailText,
  thingDisplayName,
  thingName,
  ThingRow,
  traitName,
} from './models/thing';
import { isCraftable } from './models/crafting';
import { isTemplateThing } from './models/template';
import { placedThingIds } from './models/zoneThing';
import { allTiles, Tile, tileById, tileName } from './models/tile';
import { normalizeForSearch } from './searchUtils';
import { disassemblyOf, formatDisassembleChance } from './thingDisassemble';
import {
  ancestorIds,
  categoryTreeOf,
  FOOD_CATEGORY_IDS,
  CategoryChild,
  childCategories,
  pageCategoryIds,
  subtreeIds,
} from './thingCategories';
import {
  ByRecipeKind,
  isProcessable,
  ThingRecipe,
  thingRecipesOf,
  tileRecipesOf,
} from './thingRecipePage';
import { Language, resources, toLanguage } from './i18n-resources';
import { BASE_URL } from './baseUrl';

export interface ThingListStats {
  dmg: string;
  dmgAverage: number;
  hit: number;
  dv: number;
  pv: number;
  penetration: number;
}

// The traits of a thing that the detail shows as chips, in the order of the
// chips.
export type ThingChipFlag =
  | 'noWish'
  | 'noShop'
  | 'soldExotic'
  | 'soldDrug'
  | 'godArtifact';

// A chip flag, or "the thing has added traits (craft_bonus)", which the
// detail shows as a section instead of a chip.
export type ThingFlag = ThingChipFlag | 'addedTraits';

export interface ThingListRow {
  id: string;
  name: string;
  // The name without the mark and the bracket.
  sortName: string;
  // Both languages' names, so that a search matches either of them.
  search: string;
  categoryId: string;
  // The category and its ancestors.
  categoryPath: string[];
  // A tile takes these from the thing that it is made as, and has none in a
  // version without that thing.
  weight?: number;
  materialAlias: string;
  materialName: string;
  value?: number;
  level: number;
  chance?: number;
  quality?: number;
  electricity?: number;
  // The value of the nutrition element; null if the thing has none.
  nutrition: number | null;
  // The hardness of the standard material; null if the thing has none.
  hardness: number | null;
  enchants: string;
  // The keys of slotOptions and skillOptions, for an equipment.
  slotKey?: string;
  skillKey?: string;
  // The primary attributes (STR, END, ...) of a food or a drink.
  attributes?: Record<string, number>;
  // The aliases of the elements in the elements column.
  enchantAliases: string[];
  flags: ThingFlag[];
  stats: ThingListStats | null;
  // Whether a recipe makes it, by crafting or processing. The recipes that
  // take it do not count.
  hasRecipe: boolean;
  // Whether an official map places it. Left out for a tile, whose placements
  // are not recorded, and in a version without the zone tables.
  hasPlacement?: boolean;
}

export interface ThingListCategory {
  id: string;
  name: string;
  // The path from the top ancestor, such as "Furniture > Furniture".
  label: string;
  // The names of the category and its ancestors in both languages.
  searchNames: string[];
}

export interface ThingRawColumn {
  name: string;
  // Whether every non-empty cell of the column is a number.
  numeric: boolean;
}

export interface ThingStatLabels {
  dmg: string;
  hit: string;
  dv: string;
  pv: string;
  pen: string;
}

export interface ThingListData {
  rows: ThingListRow[];
  categories: ThingListCategory[];
  // The category of a category page, which is not one of the categories above.
  rootCategory?: ThingListCategory;
  enchantOptions: FieldOption[];
  materialOptions: FieldOption[];
  // The equipment slots, keyed by the element alias.
  slotOptions: FieldOption[];
  // The pairs of skills, keyed by the two element aliases.
  skillOptions: FieldOption[];
  // The columns of things.csv. Their values are not in the rows.
  rawColumns: ThingRawColumn[];
  nutritionName: string;
  // The primary attributes that the version has, with their names.
  attributeNames: {
    alias: string;
    name: string;
    nameJa: string;
    nameEn: string;
  }[];
  statLabels: ThingStatLabels;
  // Whether the version has the tables of the initial placement.
  hasPlacementData: boolean;
}

const materialNameOf = (
  version: GameVersion,
  alias: string,
  locale: string
): string => {
  const material = alias ? materialByAlias(version, alias) : undefined;
  return material ? materialName(material, locale) : '';
};

const enchantsOf = (
  version: GameVersion,
  row: ThingRow,
  locale: string
): Enchant[] => parseEnchants(version, row.elements, locale);

/**
 * The elements column as alias -> value. The game reads an element written
 * without a value as 1 (Core.ParseElements). When an alias appears twice, the
 * last one wins.
 */
export const enchantValuesOf = (elements: string): Map<string, number> => {
  const values = new Map<string, number>();
  for (const part of listOf(elements)) {
    const [alias, rawValue] = part.split('/');
    const value = rawValue === undefined ? 1 : Number(rawValue);
    values.set(alias, Number.isFinite(value) ? value : 1);
  }
  return values;
};

export const thingListRow = (
  version: GameVersion,
  row: ThingRow,
  locale: string
): ThingListRow => {
  const chain = categoryChain(version, row.category);
  const stats = isEquipment(version, row)
    ? parseBaseStats(row.offense, row.defense)
    : null;
  const material = row.defMat
    ? materialByAlias(version, row.defMat)
    : undefined;
  const enchantValues = enchantValuesOf(row.elements);
  const placedIds = placedThingIds(version);
  const isFood = chain.some((c) => FOOD_CATEGORY_IDS.includes(c.id));
  const attributes = PRIMARY_ATTRIBUTE_ALIASES.flatMap((alias) => {
    const value = enchantValues.get(alias);
    return isFood && value !== undefined ? [[alias, value] as const] : [];
  });
  const category = categoryById(version, row.category);
  const skillKey = stats
    ? skillPairOf(version, row, category, locale)
        ?.map((element) => element.alias)
        .join(SKILL_PAIR_SEPARATOR)
    : undefined;
  const slotElement =
    stats && category && isRealAlias(category.slot)
      ? elementByAlias(version, category.slot)
      : null;

  return {
    id: row.id,
    name: thingDisplayName(version, row, locale),
    sortName: thingName(row, locale),
    search: searchTextOf((l) => thingName(row, l)),
    categoryId: row.category,
    categoryPath: chain.map((category) => category.id),
    weight: row.weight,
    materialAlias: row.defMat,
    materialName: material ? materialName(material, locale) : '',
    value: row.value,
    level: row.LV,
    chance: row.chance,
    quality: row.quality,
    electricity: row.electricity,
    nutrition: enchantValues.get('nutrition') ?? null,
    hardness: material?.hardness ?? null,
    enchants: enchantsOf(version, row, locale).map(formatEnchant).join(', '),
    ...(slotElement && { slotKey: slotElement.alias }),
    ...(skillKey && { skillKey }),
    ...(attributes.length > 0 && {
      attributes: Object.fromEntries(attributes),
    }),
    enchantAliases: [...enchantValues.keys()],
    hasRecipe: isCraftable(version, row.id) || isProcessable(version, row.id),
    ...(placedIds && { hasPlacement: placedIds.has(row.id) }),
    flags: thingFlagsOf(row),
    stats: stats && {
      dmg: formatDamage(stats),
      dmgAverage: averageDamage(stats),
      hit: stats.hit,
      dv: stats.dv,
      pv: stats.pv,
      penetration: penetrationOf(row),
    },
  };
};

const searchTextOf = (nameOf: (locale: string) => string): string =>
  `${normalizeForSearch(nameOf('ja'))}\n${normalizeForSearch(nameOf('en'))}`;

const tileListRow = (
  version: GameVersion,
  tile: Tile,
  locale: string
): ThingListRow => {
  const { row } = tile;
  const thing = thingById(version, tile.thingId);
  const material = row.defMat
    ? materialByAlias(version, row.defMat)
    : undefined;
  const name = tileName(version, tile, locale);

  return {
    id: tile.id,
    name,
    sortName: name,
    search: searchTextOf((l) => tileName(version, tile, l)),
    categoryId: row.category,
    categoryPath: categoryChain(version, row.category).map(({ id }) => id),
    weight: thing?.weight,
    materialAlias: row.defMat,
    materialName: material ? materialName(material, locale) : '',
    value: thing?.value,
    level: row.LV,
    chance: thing?.chance,
    quality: thing?.quality,
    electricity: thing?.electricity,
    nutrition: null,
    hardness: material?.hardness ?? null,
    enchants: '',
    enchantAliases: [],
    flags: thing ? thingFlagsOf(thing) : [],
    stats: null,
    // Only the tiles that can be crafted are listed.
    hasRecipe: true,
  };
};

export const thingStatLabels = (
  version: GameVersion,
  locale: string
): ThingStatLabels => {
  const label = (key: string) => langGeneralText(version, key, locale) || key;
  return {
    dmg: label('DMG'),
    hit: label('HIT'),
    dv: label('DV'),
    pv: label('PV'),
    pen: label('PEN'),
  };
};

const optionOf = (
  locale: string,
  key: string,
  names: (locale: string) => string
): FieldOption => ({
  key,
  displayName: names(locale),
  nameJa: names('ja'),
  nameEn: names('en'),
});

const byDisplayName = (a: FieldOption, b: FieldOption): number =>
  a.displayName.localeCompare(b.displayName);

// An option for each of the keys, without the empty and the repeated ones.
const optionsOf = (
  locale: string,
  keys: (string | undefined)[],
  nameOf: (key: string, locale: string) => string
): FieldOption[] =>
  [...new Set(keys)]
    .filter((key): key is string => !!key)
    .map((key) => optionOf(locale, key, (l) => nameOf(key, l)))
    .sort(byDisplayName);

const SKILL_PAIR_SEPARATOR = '/';

// The columns are those of the first record, which is of things.csv.
const rawColumnsOf = (records: Record<string, string>[]): ThingRawColumn[] => {
  const names = Object.keys(records[0] ?? {}).filter((name) => name !== '***');
  return names.map((name) => {
    const cells = records.map((record) => record[name]).filter((cell) => cell);
    return {
      name,
      numeric: cells.length > 0 && cells.every((cell) => isNumberText(cell)),
    };
  });
};

const isNumberText = (text: string): boolean =>
  text.trim() !== '' && Number.isFinite(Number(text));

const categoryNodes = (version: GameVersion): CategoryRow[] =>
  all(version, 'categories', CategorySchema);

const nonTemplateThings = (version: GameVersion): ThingRow[] =>
  allThings(version).filter((row) => !isTemplateThing(version, row.id));

export const thingPageIds = (version: GameVersion): string[] => [
  ...nonTemplateThings(version).map(({ id }) => id),
  ...allTiles(version).map(({ id }) => id),
];

export const thingPageUrl = (lang: Language, id: string): string =>
  `${BASE_URL}/${lang}/EA/things/${encodeURIComponent(id)}`;

const endSentence = (text: string, locale: string): string =>
  /[.。!?！？…♪*"”」)）]$/.test(text)
    ? text
    : `${text}${locale === 'ja' ? '。' : '.'}`;

export const thingMetaDescription = (
  { name, flavor, info }: ThingDetail,
  locale: string
): string => {
  const category =
    info.categoryPath.map((step) => step.name).join(' > ') ||
    info.categoryLabel;
  const summary = resources[toLanguage(locale)].pageMeta.thingDetail.description
    .replace('{{name}}', () => name)
    .replace('{{category}}', () => category);
  const text = flavor.trim().replace(/[,、]$/, '');
  if (!text) return summary;
  const separator = locale === 'ja' ? '' : ' ';
  return [endSentence(text, locale), summary].join(separator);
};

/**
 * The things except the templates, followed by the tiles. With a category id,
 * only those of the category and its descendants, and only the descendants as
 * the category filter's options.
 */
export const thingListData = (
  version: GameVersion,
  locale: string,
  rootCategoryId?: string
): ThingListData => {
  const tiles = allTiles(version);
  const isListed = (categoryId: string): boolean =>
    !rootCategoryId ||
    isCategoryDescendantOf(version, categoryId, rootCategoryId);
  const rows = [
    ...nonTemplateThings(version)
      .filter((row) => isListed(row.category))
      .map((row) => thingListRow(version, row, locale)),
    ...tiles
      .filter(({ row }) => isListed(row.category))
      .map((tile) => tileListRow(version, tile, locale)),
  ];
  const usedCategories = new Set(rows.flatMap((row) => row.categoryPath));
  const optionCategories = rootCategoryId
    ? subtreeIds(categoryNodes(version), rootCategoryId)
    : null;
  if (rootCategoryId) optionCategories?.delete(rootCategoryId);
  const listCategory = (category: CategoryRow): ThingListCategory => ({
    id: category.id,
    name: categoryName(category, locale),
    label: categoryPathLabel(version, category.id, locale),
    searchNames: categoryPathNames(version, category.id),
  });
  const categories = all(version, 'categories', CategorySchema)
    .filter(
      (category) =>
        usedCategories.has(category.id) &&
        (!optionCategories || optionCategories.has(category.id))
    )
    .map(listCategory);

  const root = rootCategoryId
    ? categoryById(version, rootCategoryId)
    : undefined;

  const elementName = (alias: string, l: string): string =>
    elementByAlias(version, alias)?.name(l) || alias;
  const enchantOptions = optionsOf(
    locale,
    rows.flatMap((row) => row.enchantAliases),
    elementName
  );
  const materialOptions = optionsOf(
    locale,
    rows.map((row) => row.materialAlias),
    (alias, l) => {
      const material = materialByAlias(version, alias);
      return material ? materialName(material, l) : alias;
    }
  );

  return {
    rows,
    categories,
    ...(root && { rootCategory: listCategory(root) }),
    enchantOptions,
    materialOptions,
    slotOptions: optionsOf(
      locale,
      rows.map((row) => row.slotKey),
      elementName
    ),
    skillOptions: optionsOf(
      locale,
      rows.map((row) => row.skillKey),
      (key, l) =>
        key
          .split(SKILL_PAIR_SEPARATOR)
          .map((alias) => elementName(alias, l))
          .join(' / ')
    ),
    rawColumns: rawColumnsOf([
      ...allThings(version).map((row) => row.raw),
      ...tiles.map(({ row }) => row.raw),
    ]),
    nutritionName: elementByAlias(version, 'nutrition')?.name(locale) || '',
    attributeNames: PRIMARY_ATTRIBUTE_ALIASES.flatMap((alias) => {
      const element = elementByAlias(version, alias);
      return element
        ? [
            {
              alias,
              name: element.name(locale),
              nameJa: element.name('ja'),
              nameEn: element.name('en'),
            },
          ]
        : [];
    }),
    statLabels: thingStatLabels(version, locale),
    hasPlacementData: placedThingIds(version) !== null,
  };
};

/**
 * The categories that the rows are directly in, named by their paths in both
 * languages.
 */
export const thingCategoryOptions = ({
  rows,
  categories,
  rootCategory,
}: Pick<
  ThingListData,
  'rows' | 'categories' | 'rootCategory'
>): FieldOption[] => {
  const used = new Set(rows.map((row) => row.categoryId));
  // searchNames alternates the Japanese and English names from the category up
  // to its top ancestor.
  const pathOf = (names: string[], language: 0 | 1): string =>
    names
      .filter((_, i) => i % 2 === language)
      .reverse()
      .join(' > ');
  return [...categories, ...(rootCategory ? [rootCategory] : [])]
    .filter(({ id }) => used.has(id))
    .map(({ id, label, searchNames }) => ({
      key: id,
      displayName: label,
      nameJa: pathOf(searchNames, 0),
      nameEn: pathOf(searchNames, 1),
    }))
    .sort(byDisplayName);
};

/** The names of the categories that the rows are in, by id. */
export const thingCategoryNames = ({
  categories,
  rootCategory,
}: Pick<ThingListData, 'categories' | 'rootCategory'>): Map<string, string> =>
  new Map(
    [...categories, ...(rootCategory ? [rootCategory] : [])].map(
      ({ id, name }) => [id, name]
    )
  );

/** The ids of the categories that get a page, in the order of categories.csv. */
export const thingCategoryPageIds = (version: GameVersion): string[] =>
  pageCategoryIds(categoryNodes(version), [
    ...allThings(version).map((row) => row.category),
    ...allTiles(version).map(({ row }) => row.category),
  ]);

export interface ThingCategoryTreeNode {
  id: string;
  name: string;
  depth: number;
}

/** Every category with a page as a flat tree, in the order of categories.csv. */
export const thingCategoryTree = (
  version: GameVersion,
  locale: string
): ThingCategoryTreeNode[] => {
  const names = new Map(
    categoryNodes(version).map((row) => [row.id, categoryName(row, locale)])
  );
  return categoryTreeOf(
    categoryNodes(version),
    new Set(thingCategoryPageIds(version))
  ).map(({ id, depth }) => ({ id, name: names.get(id) ?? id, depth }));
};

export interface ThingCategoryLink {
  id: string;
  name: string;
}

export interface ThingCategoryPageData {
  id: string;
  name: string;
  // The ancestors from the top, without the category itself.
  ancestors: ThingCategoryLink[];
  children: (ThingCategoryLink & Pick<CategoryChild, 'count'>)[];
  tree: ThingCategoryTreeNode[];
  list: ThingListData;
}

export const thingCategoryPageData = (
  version: GameVersion,
  id: string,
  locale: string
): ThingCategoryPageData | undefined => {
  const pageIds = new Set(thingCategoryPageIds(version));
  const category = categoryById(version, id);
  if (!category || !pageIds.has(id)) return undefined;

  const nodes = categoryNodes(version);
  const link = (categoryId: string): ThingCategoryLink => {
    const row = categoryById(version, categoryId);
    return {
      id: categoryId,
      name: row ? categoryName(row, locale) : categoryId,
    };
  };
  const list = thingListData(version, locale, id);

  return {
    id,
    name: categoryName(category, locale),
    ancestors: ancestorIds(nodes, id).map(link),
    children: childCategories(nodes, pageIds, id, list.rows).map((child) => ({
      ...link(child.id),
      count: child.count,
    })),
    tree: thingCategoryTree(version, locale),
    list,
  };
};

export interface ThingExtra {
  // The value of each element in the elements column, by alias.
  enchantValues: Record<string, number>;
  // The cells of the row by the column names of things.csv; a tile has those of
  // its own table. A numeric column holds a number, or null for an empty cell.
  raw: Record<string, string | number | null>;
}

/**
 * The values that are left out of the list rows to keep the page small. The
 * things table of the version must be registered.
 */
export const thingExtraOf = (
  version: GameVersion,
  id: string,
  rawColumns: ThingRawColumn[]
): ThingExtra | undefined => {
  const row = thingById(version, id) ?? tileById(version, id)?.row;
  if (!row) return undefined;

  return {
    enchantValues: Object.fromEntries(
      enchantValuesOf('elements' in row ? row.elements : '')
    ),
    raw: Object.fromEntries(
      rawColumns.map(({ name, numeric }) => {
        const cell = row.raw[name] ?? '';
        const value = numeric
          ? isNumberText(cell)
            ? Number(cell)
            : null
          : cell;
        return [name, value];
      })
    ),
  };
};

export interface ThingDetailExtra {
  label: string;
  value: string;
}

// What the detail shows for the disassembly. A chance is the text of the
// percent, such as "90.9%".
export type ThingDisassemblyInfo =
  | { kind: 'impossible' }
  | { kind: 'none' }
  | { kind: 'base' }
  | { kind: 'thing'; id: string; name: string; chance: string }
  | {
      kind: 'cookieOrCake';
      chance: string;
      // Linked only when the version has a page for the category.
      categories: { id: string; name: string; linked: boolean }[];
    };

// The values that a tile does not have are left out of its detail.
export interface ThingDetailInfo {
  categoryLabel: string;
  // The category and its ancestors from the top, each with a page.
  categoryPath: ThingCategoryLink[];
  // The template of a derived thing or a tile.
  template?: { id: string; name: string };
  weightText?: string;
  materialName: string;
  value?: number;
  level: number;
  chance?: number;
  // The nutrition and the hardness of a non-equipment.
  extras: ThingDetailExtra[];
  disassembly?: ThingDisassemblyInfo;
  statLabels: ThingStatLabels;
  craftSkill?: string;
  // The base stats of an equipment; null for anything else.
  stats: {
    dmg: string;
    hit: number;
    dv: number;
    pv: number;
    penetration: number;
  } | null;
}

export interface ThingDetail {
  id: string;
  name: string;
  chips: string[];
  info: ThingDetailInfo;
  flavor: string;
  lines: string[];
  enchants: string[];
  // The elements the item gains when crafted (the craft_bonus tags).
  addedTraitsHeading: string;
  addedTraits: string[];
  raw: Record<string, string>;
  recipes: ByRecipeKind<ThingRecipe>;
  uses: ByRecipeKind<ThingRecipe>;
  variations: { id: string; name: string }[];
  variationsHeading: string;
  // What the thing makes as a facility or a crafting tool.
  craftables: ByRecipeKind<ThingRecipe>;
  recipeHeadings: {
    makes: string;
    uses: string;
    crafting: string;
    processing: string;
  };
}

const TACTICS_ELEMENT_ID = '132';
const MARKSMAN_ELEMENT_ID = '133';
const CASTING_ELEMENT_ID = '304';
const MAGIC_DEVICE_ELEMENT_ID = '305';
const FORCE_WEAPON_ALIAS = 'force_weapon';

const listOf = (text: string): string[] =>
  text.split(',').filter((part) => part !== '');

const isRealAlias = (alias: string): boolean =>
  alias !== '' && alias !== '_void';

// The pair of skills of isUseSkill, as Thing.WriteNote picks them.
const skillPairOf = (
  version: GameVersion,
  row: ThingRow,
  category: CategoryRow | undefined,
  locale: string
): [Element, Element] | null => {
  if (!category || !isRealAlias(category.skill)) return null;

  const key = category.skill;
  let secondId = TACTICS_ELEMENT_ID;
  if (
    isRangedWeapon(row) &&
    !isCategoryDescendantOf(version, category.id, 'melee')
  ) {
    secondId = MARKSMAN_ELEMENT_ID;
  }
  if (traitName(row) === 'ToolRangeCane') {
    secondId = CASTING_ELEMENT_ID;
  }
  const force = enchantsOf(version, row, locale).find(
    (enchant) => enchant.alias === FORCE_WEAPON_ALIAS
  );
  // The game reads an element written without a value as 1 (Core.ParseElements).
  if (force && (force.value ?? 1) > 0) {
    secondId = CASTING_ELEMENT_ID;
    const device = elementById(version, MAGIC_DEVICE_ELEMENT_ID);
    const second = elementById(version, secondId);
    return device && second ? [device, second] : null;
  }

  const first = elementByAlias(version, key);
  const second = elementById(version, secondId);
  return first && second ? [first, second] : null;
};

// The sentences of Thing.WriteNote that follow from the CSVs alone.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Thing.cs
const noteLines = (
  version: GameVersion,
  row: ThingRow,
  locale: string
): string[] => {
  const text = (key: string, ...args: string[]) =>
    langGeneralText(version, key, locale, ...args);
  const lines: string[] = [];
  const category = categoryById(version, row.category);

  const material = row.defMat
    ? materialByAlias(version, row.defMat)
    : undefined;
  if (material) {
    lines.push(text('isMadeOf', materialName(material, locale)));
  }

  if (category) {
    lines.push(text('isCategorized', categoryName(category, locale)));
  }

  const skill = skillPairOf(version, row, category, locale);
  if (skill) {
    lines.push(
      text('isUseSkill', skill[0].name(locale), skill[1].name(locale))
    );
  }

  const slot = category && isRealAlias(category.slot) ? category.slot : '';
  const slotElement = slot ? elementByAlias(version, slot) : null;
  if (slotElement) {
    lines.push(text('isEquipable', slotElement.name(locale)));
  }

  if (row.electricity > 0) {
    lines.push(text('isGenerateElectricity', `${row.electricity}`));
  } else if (row.electricity < 0) {
    lines.push(text('isConsumeElectricity', `${-row.electricity}`));
  }

  const trait = traitName(row);
  if (trait) {
    lines.push(text(`hint_Trait${trait}`), text(`hint_Trait${trait}2`));
  }

  const tags = listOf(row.tag);
  if (tags.includes('tourism')) lines.push(text('isTourism'));
  if (tags.includes('throwWeapon')) lines.push(text('isThrowWeapon'));
  if (tags.includes('rareResource')) lines.push(text('isRareResource'));

  return lines.filter((line) => line !== '');
};

const nonEquipmentExtras = (
  version: GameVersion,
  row: ThingRow,
  locale: string
): ThingDetailExtra[] => {
  const extras: ThingDetailExtra[] = [];

  const nutrition = enchantsOf(version, row, locale).find(
    (enchant) => enchant.alias === 'nutrition'
  );
  if (nutrition?.value != null) {
    extras.push({ label: nutrition.name, value: `${nutrition.value}` });
  }

  const showsHardness =
    isCategoryDescendantOf(version, row.category, 'throw') ||
    isCategoryDescendantOf(version, row.category, 'resource');
  const material = row.defMat
    ? materialByAlias(version, row.defMat)
    : undefined;
  if (showsHardness && material) {
    extras.push({
      label: resources[toLanguage(locale)].thing.hardness,
      value: `${material.hardness}`,
    });
  }

  return extras;
};

// The ids that the wish candidates of ActEffect.cs let through even when the
// quality is 4 or more or the tag has noWish (the cases of its switch).
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/ActEffect.cs
const ALWAYS_WISHABLE_IDS = ['medal', 'plat', 'money', 'money2'];

const chipFlagsOf = (row: ThingRow): ThingChipFlag[] => {
  const tags = listOf(row.tag);
  // spawnLists.csv stocks shop_generalExotic with the tag "-noShop,exotic" and
  // shop_drug with "drug,-noShop".
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Trait.cs#L2556
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Trait.cs#L2716
  // SpawnList takes only the rows with chance > 0 as the stock.
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/SpawnList.cs#L73
  const sold = (tag: string) =>
    tags.includes(tag) && !tags.includes('noShop') && row.chance > 0;
  const noWish =
    !tags.includes('godArtifact') &&
    !ALWAYS_WISHABLE_IDS.includes(row.id) &&
    (tags.includes('noWish') || row.quality >= 4);
  const flags: [ThingChipFlag, boolean][] = [
    ['noWish', noWish],
    ['noShop', tags.includes('noShop')],
    ['soldExotic', sold('exotic')],
    ['soldDrug', sold('drug')],
    ['godArtifact', tags.includes('godArtifact')],
  ];
  return flags.filter(([, on]) => on).map(([flag]) => flag);
};

const CRAFT_BONUS_PREFIX = 'craft_bonus/';

/** The chip flags followed by addedTraits, if the thing has a craft_bonus. */
export const thingFlagsOf = (row: ThingRow): ThingFlag[] => [
  ...chipFlagsOf(row),
  ...(listOf(row.tag).some(
    (tag) =>
      tag.startsWith(CRAFT_BONUS_PREFIX) &&
      tag.length > CRAFT_BONUS_PREFIX.length
  )
    ? (['addedTraits'] as const)
    : []),
];

const chipsOf = (row: ThingRow, locale: string): string[] => {
  const t = resources[toLanguage(locale)].thing;
  const labels: Record<ThingChipFlag, string> = {
    noWish: t.chipNoWish,
    noShop: t.chipNoShop,
    soldExotic: t.chipSoldExotic,
    soldDrug: t.chipSoldDrug,
    godArtifact: t.chipGodArtifact,
  };
  return chipFlagsOf(row).map((flag) => labels[flag]);
};

const COOKIE_OR_CAKE_CATEGORY_IDS = ['meal_cookie', 'meal_cake'];

const disassemblyInfoOf = (
  version: GameVersion,
  row: ThingRow,
  locale: string,
  pageIds: ReadonlySet<string>
): ThingDisassemblyInfo => {
  const disassembly = disassemblyOf(
    {
      id: row.id,
      trait: row.trait,
      quality: row.quality,
      components: row.components,
      elements: row.elements,
      defMat: row.defMat,
      equipment: isEquipment(version, row),
    },
    {
      thingExists: (id) => thingById(version, id) !== undefined,
      materialCategory: (alias) => materialByAlias(version, alias)?.category,
    }
  );

  switch (disassembly.kind) {
    case 'thing': {
      const dest = thingById(version, disassembly.id)!;
      return {
        kind: 'thing',
        id: disassembly.id,
        name: thingDisplayName(version, dest, locale),
        chance: formatDisassembleChance(disassembly.chance),
      };
    }
    case 'cookieOrCake': {
      return {
        kind: 'cookieOrCake',
        chance: formatDisassembleChance(disassembly.chance),
        categories: COOKIE_OR_CAKE_CATEGORY_IDS.map((id) => {
          const category = categoryById(version, id);
          return {
            id,
            name: category ? categoryName(category, locale) : id,
            linked: pageIds.has(id),
          };
        }),
      };
    }
    default:
      return disassembly;
  }
};

const headingOf = (template: string, name: string): string =>
  template.replace('{{name}}', () => name);

const templateLinkOf = (
  version: GameVersion,
  id: string,
  locale: string
): ThingDetailInfo['template'] => {
  const row = thingById(version, id);
  return row && { id, name: thingDisplayName(version, row, locale) };
};

const recipeHeadingsOf = (
  name: string,
  locale: string
): ThingDetail['recipeHeadings'] => {
  const t = resources[toLanguage(locale)].thing;
  const withName = (template: string) => headingOf(template, name);
  return {
    makes: withName(t.recipeMakesHeading),
    uses: withName(t.recipeUsesHeading),
    crafting: withName(t.craftingItemsHeading),
    processing: withName(t.processingItemsHeading),
  };
};

const categoryLinksOf = (
  version: GameVersion,
  categoryId: string,
  locale: string
): ThingCategoryLink[] =>
  categoryChain(version, categoryId)
    .map((category) => ({
      id: category.id,
      name: categoryName(category, locale),
    }))
    .reverse();

const tileDetail = (
  version: GameVersion,
  tile: Tile,
  locale: string
): ThingDetail => {
  const { row } = tile;
  const thing = thingById(version, tile.thingId);
  const pageIds = new Set(thingCategoryPageIds(version));
  const name = tileName(version, tile, locale);
  const none = { crafting: [], processing: [] };

  return {
    id: tile.id,
    name,
    chips: thing ? chipsOf(thing, locale) : [],
    info: {
      categoryLabel: categoryPathLabel(version, row.category, locale) || '-',
      categoryPath: categoryLinksOf(version, row.category, locale),
      template: templateLinkOf(version, tile.thingId, locale),
      weightText: thing && formatWeight(thing.weight),
      materialName: materialNameOf(version, row.defMat, locale) || '-',
      value: thing?.value,
      level: row.LV,
      chance: thing?.chance,
      extras: [],
      statLabels: thingStatLabels(version, locale),
      stats: null,
    },
    flavor: thingDetailText(row, locale),
    lines: [],
    enchants: [],
    addedTraitsHeading: '',
    addedTraits: [],
    raw: row.raw,
    variations: [],
    variationsHeading: '',
    recipes: tileRecipesOf(version, tile.id, locale, pageIds),
    uses: none,
    craftables: none,
    recipeHeadings: recipeHeadingsOf(name, locale),
  };
};

/** The id is that of a thing, or else the recipe id of a tile. */
export const thingDetail = (
  version: GameVersion,
  id: string,
  locale: string
): ThingDetail | undefined => {
  const row = thingById(version, id);
  if (!row) {
    const tile = tileById(version, id);
    return tile && tileDetail(version, tile, locale);
  }

  const equipment = isEquipment(version, row);
  const stats = parseBaseStats(row.offense, row.defense);
  const pageIds = new Set(thingCategoryPageIds(version));
  const { recipes, uses, craftables, craftSkill } = thingRecipesOf(
    version,
    row,
    locale,
    pageIds
  );

  return {
    id: row.id,
    name: thingDisplayName(version, row, locale),
    chips: [
      ...(isTemplateThing(version, row.id)
        ? [resources[toLanguage(locale)].thing.chipTemplate]
        : []),
      ...chipsOf(row, locale),
    ],
    info: {
      categoryLabel: categoryPathLabel(version, row.category, locale) || '-',
      categoryPath: categoryLinksOf(version, row.category, locale),
      template: templateLinkOf(version, row._origin, locale),
      weightText: formatWeight(row.weight),
      materialName: materialNameOf(version, row.defMat, locale) || '-',
      value: row.value,
      level: row.LV,
      chance: row.chance,
      extras: equipment ? [] : nonEquipmentExtras(version, row, locale),
      disassembly: disassemblyInfoOf(version, row, locale, pageIds),
      statLabels: thingStatLabels(version, locale),
      ...(craftSkill && { craftSkill }),
      stats: equipment
        ? {
            dmg: formatDamage(stats),
            hit: stats.hit,
            dv: stats.dv,
            pv: stats.pv,
            penetration: penetrationOf(row),
          }
        : null,
    },
    flavor: thingDetailText(row, locale),
    lines: noteLines(version, row, locale),
    // The nutrition is shown in the basic info.
    enchants: enchantsOf(version, row, locale)
      .filter((enchant) => enchant.alias !== 'nutrition')
      .map(formatEnchant),
    addedTraitsHeading:
      langGeneralText(version, 'additional_trait', locale) ||
      resources[toLanguage(locale)].thing.addedTraits,
    addedTraits: parseCraftBonuses(version, row.tag, locale).map(formatEnchant),
    raw: row.raw,
    variations: [
      ...derivedThingsOf(version, row.id).map((derived) => ({
        id: derived.id,
        name: thingDisplayName(version, derived, locale),
      })),
      ...allTiles(version)
        .filter((tile) => tile.thingId === row.id)
        .map((tile) => ({
          id: tile.id,
          name: tileName(version, tile, locale),
        })),
    ],
    variationsHeading: headingOf(
      resources[toLanguage(locale)].thing.variationsHeading,
      thingDisplayName(version, row, locale)
    ),
    recipes,
    uses,
    craftables,
    recipeHeadings: recipeHeadingsOf(
      thingDisplayName(version, row, locale),
      locale
    ),
  };
};
