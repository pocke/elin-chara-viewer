import { all, GameVersion } from './db';
import { elementByAlias, elementById } from './models/element';
import {
  allThings,
  averageDamage,
  CategorySchema,
  Enchant,
  categoryById,
  categoryChain,
  categoryName,
  formatDamage,
  formatEnchant,
  formatWeight,
  isCategoryDescendantOf,
  isEquipment,
  langGeneralText,
  materialByAlias,
  materialName,
  parseBaseStats,
  parseEnchants,
  thingById,
  thingDetailText,
  thingName,
  ThingRow,
} from './models/thing';
import { normalizeForSearch } from './searchUtils';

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
}

export interface ThingListData {
  rows: ThingListRow[];
  categories: ThingListCategory[];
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
    name: thingName(row, locale),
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
    }));
  return { rows, categories };
};

export interface ThingDetailStat {
  label: string;
  value: string;
}

export interface ThingDetail {
  id: string;
  name: string;
  weightText: string;
  // DMG / HIT / DV / PV of an equipment; null for anything else.
  equipmentStats: ThingDetailStat[] | null;
  // Equipment stats are the base values unless the item is unique (quality 4).
  baseValuesOnly: boolean;
  // The nutrition and hardness lines of a non-equipment.
  statLines: string[];
  flavor: string;
  lines: string[];
  enchants: string[];
  raw: {
    id: string;
    level: number;
    value: number;
    chance: number;
    quality: number;
    tag: string;
    trait: string;
    components: string;
    factory: string;
  };
}

const UNIQUE_QUALITY = 4;
const MARKSMAN_ELEMENT_ID = '133';
const MELEE_SKILL_ELEMENT_ID = '132';

const listOf = (text: string): string[] =>
  text.split(',').filter((part) => part !== '');

const hasRealSlot = (slot: string): boolean => slot !== '' && slot !== '_void';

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

  const skill = category?.skill
    ? elementByAlias(version, category.skill)
    : null;
  if (category && hasRealSlot(category.skill) && skill) {
    const isRanged = isCategoryDescendantOf(version, category.id, 'ranged');
    const secondary = elementById(
      version,
      isRanged ? MARKSMAN_ELEMENT_ID : MELEE_SKILL_ELEMENT_ID
    );
    if (secondary) {
      lines.push(
        text('isUseSkill', skill.name(locale), secondary.name(locale))
      );
    }
  }

  const slot = category && hasRealSlot(category.slot) ? category.slot : '';
  const slotElement = slot ? elementByAlias(version, slot) : null;
  if (slotElement) {
    lines.push(text('isEquipable', slotElement.name(locale)));
  }

  if (row.electricity > 0) {
    lines.push(text('isGenerateElectricity', `${row.electricity}`));
  } else if (row.electricity < 0) {
    lines.push(text('isConsumeElectricity', `${-row.electricity}`));
  }

  const tags = listOf(row.tag);
  if (tags.includes('throwWeapon')) lines.push(text('isThrowWeapon'));
  if (tags.includes('rareResource')) lines.push(text('isRareResource'));
  if (tags.includes('tourism')) lines.push(text('isTourism'));

  const trait = listOf(row.trait)[0];
  if (trait) {
    const hint = text(`hint_Trait${trait}`);
    if (hint) lines.push(hint);
  }

  return lines.filter((line) => line !== '');
};

const nonEquipmentStatLines = (
  version: GameVersion,
  row: ThingRow,
  locale: string
): string[] => {
  const lines: string[] = [];

  const nutrition = enchantsOf(version, row, locale).find(
    (enchant) => enchant.alias === 'nutrition'
  );
  if (nutrition?.value != null) {
    lines.push(
      langGeneralText(version, '_nutrition', locale, `${nutrition.value}`)
    );
  }

  const showsHardness =
    isCategoryDescendantOf(version, row.category, 'throw') ||
    isCategoryDescendantOf(version, row.category, 'resource');
  const material = row.defMat
    ? materialByAlias(version, row.defMat)
    : undefined;
  if (showsHardness && material) {
    lines.push(
      langGeneralText(version, '_hardness', locale, `${material.hardness}`)
    );
  }

  return lines.filter((line) => line !== '');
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
  const label = (key: string) => langGeneralText(version, key, locale) || key;

  return {
    id: row.id,
    name: thingName(row, locale),
    weightText: formatWeight(row.weight),
    equipmentStats: equipment
      ? [
          { label: label('DMG'), value: formatDamage(stats) },
          { label: label('HIT'), value: `${stats.hit}` },
          { label: label('DV'), value: `${stats.dv}` },
          { label: label('PV'), value: `${stats.pv}` },
        ]
      : null,
    baseValuesOnly: equipment && row.quality !== UNIQUE_QUALITY,
    statLines: equipment ? [] : nonEquipmentStatLines(version, row, locale),
    flavor: thingDetailText(row, locale),
    lines: noteLines(version, row, locale),
    // The nutrition is already shown among the stats.
    enchants: enchantsOf(version, row, locale)
      .filter((enchant) => enchant.alias !== 'nutrition')
      .map(formatEnchant),
    raw: {
      id: row.id,
      level: row.LV,
      value: row.value,
      chance: row.chance,
      quality: row.quality,
      tag: row.tag,
      trait: row.trait,
      components: row.components,
      factory: row.factory,
    },
  };
};
