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
  parseEnchants,
  thingById,
  thingDetailText,
  thingName,
  ThingRow,
  traitName,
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
  // The nonzero ones of DMG / HIT / DV / PV / PEN of an equipment; null when it
  // has none or the thing is not an equipment.
  equipmentStats: ThingDetailStat[] | null;
  // DMG / HIT / DV / PV are base values unless the item is unique (quality
  // 4); false when none of them is shown. PEN is read as is from substats.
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
    dice: string;
  };
}

const UNIQUE_QUALITY = 4;
const TACTICS_ELEMENT_ID = '132';
const MARKSMAN_ELEMENT_ID = '133';
const CASTING_ELEMENT_ID = '304';
const MAGIC_DEVICE_ELEMENT_ID = '305';
const FORCE_WEAPON_ALIAS = 'force_weapon';

const signed = (value: number): string =>
  value > 0 ? `+${value}` : `${value}`;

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
  const nonzeroStats = [
    { label: label('DMG'), value: stats.dmg },
    { label: label('HIT'), value: stats.hit },
    { label: label('DV'), value: stats.dv },
    { label: label('PV'), value: stats.pv },
  ]
    .filter((stat) => stat.value !== 0)
    .map((stat) => ({ label: stat.label, value: signed(stat.value) }));
  const hasMaterialStats = nonzeroStats.length > 0;
  const penetration = penetrationOf(row);
  if (penetration !== 0) {
    nonzeroStats.push({
      label: label('PEN'),
      value: `${signed(penetration)}%`,
    });
  }
  const equipmentStats =
    equipment && nonzeroStats.length > 0 ? nonzeroStats : null;

  return {
    id: row.id,
    name: thingName(row, locale),
    weightText: formatWeight(row.weight),
    equipmentStats,
    baseValuesOnly:
      equipment && hasMaterialStats && row.quality !== UNIQUE_QUALITY,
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
      dice: stats.diceCount > 0 ? `${stats.diceCount}d${stats.diceSides}` : '',
    },
  };
};
