import { z } from 'zod';
import { all, GameVersion, hasTable, onVersionForgotten } from '../db';
import { categoryChainOf } from '../thingCategories';
import { elementByAlias } from './element';

const ThingColumnsSchema = z.object({
  __meta: z.object({
    defaultSortKey: z.number(),
  }),
  id: z.string(),
  name_JP: z.string().default(''),
  name: z.string().default(''),
  category: z.string().default(''),
  value: z.coerce.number().default(0),
  LV: z.coerce.number().default(0),
  chance: z.coerce.number().default(0),
  quality: z.coerce.number().default(0),
  weight: z.coerce.number().default(0),
  electricity: z.coerce.number().default(0),
  trait: z.string().default(''),
  elements: z.string().default(''),
  offense: z.string().default(''),
  defense: z.string().default(''),
  substats: z.string().default(''),
  tag: z.string().default(''),
  defMat: z.string().default(''),
  components: z.string().default(''),
  factory: z.string().default(''),
  detail_JP: z.string().default(''),
  detail: z.string().default(''),
  // The id of the thing that this one is derived from. The older versions do not
  // have the column.
  _origin: z.string().default(''),
  raw: z.record(z.string(), z.string()),
});

// The typed columns of a schema coerce numbers and drop the others, so the row
// is kept as it was read beside them.
export const withRawColumns = <T extends z.ZodType>(columns: T) =>
  z.preprocess((input) => {
    if (typeof input !== 'object' || input === null) return input;
    const raw: Record<string, unknown> = { ...input };
    delete raw.__meta;
    return { ...input, raw };
  }, columns);

export const ThingSchema = withRawColumns(ThingColumnsSchema);

export type ThingRow = z.infer<typeof ThingSchema>;

export const CategorySchema = z.object({
  id: z.string(),
  name_JP: z.string().default(''),
  name: z.string().default(''),
  _parent: z.string().default(''),
  slot: z.string().default(''),
  skill: z.string().default(''),
  tag: z.string().default(''),
});

export type CategoryRow = z.infer<typeof CategorySchema>;

// A row of recipes.csv, the recipes of the crafting tools.
export const RecipeSchema = z.object({
  id: z.string(),
  factory: z.string().default(''),
  type: z.string().default(''),
  thing: z.string().default(''),
  num: z.string().default(''),
  ing1: z.string().default(''),
  ing2: z.string().default(''),
  tag: z.string().default(''),
});

export type RecipeRow = z.infer<typeof RecipeSchema>;

export const MaterialSchema = z.object({
  alias: z.string(),
  name_JP: z.string().default(''),
  name: z.string().default(''),
  category: z.string().default(''),
  hardness: z.coerce.number().default(0),
});

export type MaterialRow = z.infer<typeof MaterialSchema>;

export const LangGeneralSchema = z.object({
  id: z.string(),
  text_JP: z.string().default(''),
  text: z.string().default(''),
});

type LangGeneralRow = z.infer<typeof LangGeneralSchema>;

export const byVersion = <T>(build: (version: GameVersion) => T) => {
  const cache = new Map<GameVersion, T>();
  onVersionForgotten((version) => cache.delete(version));
  return (version: GameVersion): T => {
    if (!cache.has(version)) {
      cache.set(version, build(version));
    }
    return cache.get(version)!;
  };
};

const thingMap = byVersion(
  (version) =>
    new Map(all(version, 'things', ThingSchema).map((row) => [row.id, row]))
);

const derivedMap = byVersion((version) => {
  const derived = new Map<string, ThingRow[]>();
  for (const row of all(version, 'things', ThingSchema)) {
    if (!row._origin) continue;
    const rows = derived.get(row._origin) ?? [];
    rows.push(row);
    derived.set(row._origin, rows);
  }
  return derived;
});

const categoryMap = byVersion(
  (version) =>
    new Map(
      all(version, 'categories', CategorySchema).map((row) => [row.id, row])
    )
);

const materialMap = byVersion(
  (version) =>
    new Map(
      all(version, 'materials', MaterialSchema).map((row) => [row.alias, row])
    )
);

const langGeneralMap = byVersion(
  (version): Map<string, LangGeneralRow> =>
    hasTable(version, 'langGeneral')
      ? new Map(
          all(version, 'langGeneral', LangGeneralSchema).map((row) => [
            row.id,
            row,
          ])
        )
      : new Map()
);

export const allThings = (version: GameVersion): ThingRow[] =>
  all(version, 'things', ThingSchema);

export const thingById = (
  version: GameVersion,
  id: string
): ThingRow | undefined => thingMap(version).get(id);

/**
 * The things derived from the thing, in the order of things.csv. A thing with
 * any is never in the game itself: one of them is made in its place
 * (ThingGen._Create).
 * https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/ThingGen.cs
 */
export const derivedThingsOf = (version: GameVersion, id: string): ThingRow[] =>
  derivedMap(version).get(id) ?? [];

const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

// A few things such as spellbook have no English name, and the game shows
// their id, so they are capitalized as a stand-in.
export const thingName = (row: ThingRow, locale: string): string =>
  (locale === 'ja' ? row.name_JP : row.name) || capitalize(row.id);

const BRACKET_OPEN = '《';
const BRACKET_CLOSE = '》';

const titleCase = (text: string): string =>
  text.replace(
    /(^|\s)(\S)/g,
    (_, space: string, letter: string) => `${space}${letter.toUpperCase()}`
  );

// The mark and the bracket that Thing.GetName puts on the name of an item with
// a quality. The rarity comes from the quality column, 4 is Artifact and 2 / 3
// are Legendary / Mythical; the random epithet of a legendary equipment is not
// reproduced, nor is the altName of the material that goes before it.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Thing.cs
export const decorateThingName = (
  name: string,
  quality: number,
  equipment: boolean,
  locale: string
): string => {
  if (quality !== 2 && quality !== 3 && quality !== 4) return name;
  const text = locale === 'ja' ? name : titleCase(name);
  if (quality === 4) {
    return equipment ? `★${BRACKET_OPEN}${text}${BRACKET_CLOSE}` : `★${text}`;
  }
  return `☆${text}`;
};

export const thingDisplayName = (
  version: GameVersion,
  row: ThingRow,
  locale: string
): string =>
  decorateThingName(
    thingName(row, locale),
    row.quality,
    isEquipment(version, row),
    locale
  );

export const thingDetailText = (
  row: Pick<ThingRow, 'detail' | 'detail_JP'>,
  locale: string
): string =>
  locale === 'ja' ? row.detail_JP || row.detail : row.detail || row.detail_JP;

// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Thing.cs
export const formatWeight = (weight: number): string => {
  const digits = weight === 0 ? 0 : weight >= 1000 ? 1 : 2;
  return `${(weight / 1000).toFixed(digits)}s`;
};

export const categoryName = (row: CategoryRow, locale: string): string =>
  (locale === 'ja' ? row.name_JP : row.name) || row.id;

export const categoryById = (
  version: GameVersion,
  id: string
): CategoryRow | undefined => categoryMap(version).get(id);

/** The category followed by its ancestors, nearest first. */
export const categoryChain = (
  version: GameVersion,
  id: string
): CategoryRow[] =>
  categoryChainOf((categoryId) => categoryById(version, categoryId), id);

/** The names from the top ancestor down to the category, joined with " > ". */
export const categoryPathLabel = (
  version: GameVersion,
  id: string,
  locale: string
): string => {
  const chain = categoryChain(version, id);
  if (chain.length === 0) return id;
  return chain
    .map((category) => categoryName(category, locale))
    .reverse()
    .join(' > ');
};

/**
 * The Japanese and English names of the category and its ancestors, alternating
 * from the category up.
 */
export const categoryPathNames = (version: GameVersion, id: string): string[] =>
  categoryChain(version, id).flatMap((category) => [
    categoryName(category, 'ja'),
    categoryName(category, 'en'),
  ]);

/** The category itself counts as its own descendant, as in the game's IsChildOf. */
export const isCategoryDescendantOf = (
  version: GameVersion,
  id: string,
  ancestorId: string
): boolean =>
  categoryChain(version, id).some((category) => category.id === ancestorId);

export const materialByAlias = (
  version: GameVersion,
  alias: string
): MaterialRow | undefined => materialMap(version).get(alias);

export const materialName = (row: MaterialRow, locale: string): string =>
  (locale === 'ja' ? row.name_JP : row.name) || row.alias;

const hasSlot = (category: CategoryRow | undefined): boolean =>
  Boolean(category?.slot) && category?.slot !== '_void';

// TraitToolRange, TraitAmmo and their subclasses, named as the first element
// of the trait column (the class name without the Trait prefix).
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/TraitToolRange.cs
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/TraitAmmo.cs
const RANGED_WEAPON_TRAITS = new Set([
  'ToolRange',
  'ToolRangeGunRocket',
  'ToolRangeSling',
  'ToolRangeGun',
  'ToolRangeGunGravity',
  'ToolRangeCane',
  'ToolRangeBow',
  'ToolRangeCrossbow',
  'ToolRangeGunEnergy',
]);

export const AMMO_TRAITS = new Set([
  'Ammo',
  'AmmoRocket',
  'AmmoTalisman',
  'AmmoBolt',
  'AmmoStone',
  'AmmoArrow',
  'AmmoBullet',
  'AmmoEnergy',
]);

export const traitName = (row: ThingRow): string => row.trait.split(',')[0];

export const isRangedWeapon = (row: ThingRow): boolean =>
  RANGED_WEAPON_TRAITS.has(traitName(row));

// Card.IsEquipmentOrRangedOrAmmo
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Card.cs
// A category's slot is not inherited from its parent.
export const isEquipment = (version: GameVersion, row: ThingRow): boolean =>
  hasSlot(categoryById(version, row.category)) ||
  isRangedWeapon(row) ||
  AMMO_TRAITS.has(traitName(row));

export interface BaseStats {
  diceCount: number;
  diceSides: number;
  hit: number;
  dmg: number;
  dv: number;
  pv: number;
}

const numbersOf = (text: string): number[] =>
  text
    .split(',')
    .filter((part) => part.trim() !== '')
    .map((part) => Number(part));

const numberAt = (numbers: number[], index: number): number =>
  Number.isFinite(numbers[index]) ? numbers[index] : 0;

/** offense is [dice count, dice sides, HIT, DMG] and defense is [DV, PV]. */
export const parseBaseStats = (offense: string, defense: string): BaseStats => {
  const off = numbersOf(offense);
  const def = numbersOf(defense);
  return {
    diceCount: numberAt(off, 0),
    diceSides: numberAt(off, 1),
    hit: numberAt(off, 2),
    dmg: numberAt(off, 3),
    dv: numberAt(def, 0),
    pv: numberAt(def, 1),
  };
};

// Thing.Penetration is the first element of substats.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Thing.cs
export const penetrationOf = (row: ThingRow): number =>
  numberAt(numbersOf(row.substats), 0);

export const formatDamage = ({
  diceCount,
  diceSides,
  dmg,
}: Pick<BaseStats, 'diceCount' | 'diceSides' | 'dmg'>): string => {
  if (diceCount <= 0) return `${dmg}`;
  const dice = `${diceCount}d${diceSides}`;
  if (dmg === 0) return dice;
  return dmg > 0 ? `${dice}+${dmg}` : `${dice}${dmg}`;
};

export const averageDamage = ({
  diceCount,
  diceSides,
  dmg,
}: Pick<BaseStats, 'diceCount' | 'diceSides' | 'dmg'>): number =>
  (diceCount * (diceSides + 1)) / 2 + dmg;

export interface Enchant {
  alias: string;
  name: string;
  value: number | null;
}

export const parseEnchants = (
  version: GameVersion,
  elements: string,
  locale: string
): Enchant[] =>
  elements
    .split(',')
    .filter((part) => part !== '')
    .map((part) => {
      const [alias, rawValue] = part.split('/');
      const value = rawValue === undefined ? null : Number(rawValue);
      return {
        alias,
        name: elementByAlias(version, alias)?.name(locale) || alias,
        value: value !== null && Number.isFinite(value) ? value : null,
      };
    });

// A craft_bonus tag is craft_bonus/<element alias>/<value>.
export const parseCraftBonuses = (
  version: GameVersion,
  tag: string,
  locale: string
): Enchant[] =>
  parseEnchants(
    version,
    tag
      .split(',')
      .filter((part) => part.startsWith('craft_bonus/'))
      .map((part) => part.slice('craft_bonus/'.length))
      .join(','),
    locale
  );

export const formatEnchant = ({ name, value }: Enchant): string => {
  if (value === null) return name;
  return value > 0 ? `${name} +${value}` : `${name} ${value}`;
};

/** Looks a sentence up in langGeneral and fills in #1, #2, ... */
export const langGeneralText = (
  version: GameVersion,
  key: string,
  locale: string,
  ...args: string[]
): string => {
  const row = langGeneralMap(version).get(key);
  if (!row) return '';
  const template =
    locale === 'ja' ? row.text_JP || row.text : row.text || row.text_JP;
  return args.reduce(
    (text, arg, index) => text.replaceAll(`#${index + 1}`, () => arg),
    template
  );
};
