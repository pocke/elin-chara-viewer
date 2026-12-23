import { all, GameVersion } from './db';
import { elementByAlias, elementById } from './models/element';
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
import { normalizeForSearch } from './searchUtils';
import { resources, toLanguage } from './i18n-resources';

export interface ThingListStats {
  dmg: string;
  dmgAverage: number;
  hit: number;
  dv: number;
  pv: number;
}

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
  weight: number;
  materialName: string;
  value: number;
  level: number;
  chance: number;
  enchants: string;
  stats: ThingListStats | null;
}

export interface ThingListCategory {
  id: string;
  name: string;
  // The path from the top ancestor, such as "Furniture > Furniture".
  label: string;
  // The names of the category and its ancestors in both languages.
  searchNames: string[];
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
  statLabels: ThingStatLabels;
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

const listRow = (
  version: GameVersion,
  row: ThingRow,
  locale: string
): ThingListRow => {
  const chain = categoryChain(version, row.category);
  const stats = isEquipment(version, row)
    ? parseBaseStats(row.offense, row.defense)
    : null;

  return {
    id: row.id,
    name: thingDisplayName(version, row, locale),
    sortName: thingName(row, locale),
    search: `${normalizeForSearch(thingName(row, 'ja'))}\n${normalizeForSearch(thingName(row, 'en'))}`,
    categoryId: row.category,
    categoryPath: chain.map((category) => category.id),
    weight: row.weight,
    materialName: materialNameOf(version, row.defMat, locale),
    value: row.value,
    level: row.LV,
    chance: row.chance,
    enchants: enchantsOf(version, row, locale).map(formatEnchant).join(', '),
    stats: stats && {
      dmg: formatDamage(stats),
      dmgAverage: averageDamage(stats),
      hit: stats.hit,
      dv: stats.dv,
      pv: stats.pv,
    },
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

export const thingListData = (
  version: GameVersion,
  locale: string
): ThingListData => {
  const rows = allThings(version).map((row) => listRow(version, row, locale));
  const usedCategories = new Set(rows.flatMap((row) => row.categoryPath));
  const categories = all(version, 'categories', CategorySchema)
    .filter((category) => usedCategories.has(category.id))
    .map((category) => ({
      id: category.id,
      name: categoryName(category, locale),
      label: categoryPathLabel(version, category.id, locale),
      searchNames: categoryPathNames(version, category.id),
    }));
  return { rows, categories, statLabels: thingStatLabels(version, locale) };
};

export interface ThingDetailExtra {
  label: string;
  value: string;
}

export interface ThingDetailInfo {
  categoryLabel: string;
  weightText: string;
  materialName: string;
  value: number;
  level: number;
  chance: number;
  // The nutrition and the hardness of a non-equipment.
  extras: ThingDetailExtra[];
  statLabels: ThingStatLabels;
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

// The pair of skill names of isUseSkill, as Thing.WriteNote picks them.
const skillPairOf = (
  version: GameVersion,
  row: ThingRow,
  category: CategoryRow | undefined,
  locale: string
): [string, string] | null => {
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
    return device && second ? [device.name(locale), second.name(locale)] : null;
  }

  const first = elementByAlias(version, key);
  const second = elementById(version, secondId);
  return first && second ? [first.name(locale), second.name(locale)] : null;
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
    lines.push(text('isUseSkill', skill[0], skill[1]));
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

const chipsOf = (row: ThingRow, locale: string): string[] => {
  const t = resources[toLanguage(locale)].thing;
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
  return [
    ...(noWish ? [t.chipNoWish] : []),
    ...(tags.includes('noShop') ? [t.chipNoShop] : []),
    ...(sold('exotic') ? [t.chipSoldExotic] : []),
    ...(sold('drug') ? [t.chipSoldDrug] : []),
    ...(tags.includes('godArtifact') ? [t.chipGodArtifact] : []),
  ];
};

export const thingDetail = (
  version: GameVersion,
  id: string,
  locale: string
): ThingDetail | undefined => {
  const row = thingById(version, id);
  if (!row) return undefined;

  const equipment = isEquipment(version, row);
  const stats = parseBaseStats(row.offense, row.defense);

  return {
    id: row.id,
    name: thingDisplayName(version, row, locale),
    chips: chipsOf(row, locale),
    info: {
      categoryLabel: categoryPathLabel(version, row.category, locale) || '-',
      weightText: formatWeight(row.weight),
      materialName: materialNameOf(version, row.defMat, locale) || '-',
      value: row.value,
      level: row.LV,
      chance: row.chance,
      extras: equipment ? [] : nonEquipmentExtras(version, row, locale),
      statLabels: thingStatLabels(version, locale),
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
  };
};
