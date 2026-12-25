import { GameVersion } from '../db';
import {
  factoriesMadeBy,
  factoryOf,
  parseComponents,
  RANDOM_WEAPON_IDS,
  RecipeCandidate,
  RecipeIngredient,
  resolveIngredients,
  SELF_FACTORY,
  WEAPON_RECIPE_IDS,
} from '../thingRecipe';
import {
  allThings,
  byVersion,
  categoryById,
  derivedThingsOf,
  thingById,
  ThingRow,
} from './thing';

// Those that others are derived from are left out of what can be crafted and of
// what crafts.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/RecipeManager.cs
export const realThings = byVersion((version): ThingRow[] =>
  allThings(version).filter(
    ({ id }) => derivedThingsOf(version, id).length === 0
  )
);

// The things that can craft each factory, the one with the factory's own id
// first.
const facilityMap = byVersion((version) => {
  const facilities = new Map<string, string[]>();
  for (const { id, _origin, trait } of realThings(version)) {
    // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Trait.cs
    for (const factory of factoriesMadeBy(_origin || id, trait)) {
      const ids = facilities.get(factory) ?? [];
      facilities.set(factory, id === factory ? [id, ...ids] : [...ids, id]);
    }
  }
  return facilities;
});

export const ingredientExists = (
  version: GameVersion,
  { id, category }: RecipeCandidate
): boolean =>
  category
    ? categoryById(version, id) !== undefined
    : thingById(version, id) !== undefined;

export interface Crafting {
  facilityIds: string[];
  ingredients: RecipeIngredient[];
}

/** null when the game does not list the recipe. */
export const craftingOf = (
  version: GameVersion,
  factory: string | null,
  ingredients: RecipeIngredient[] | null
): Crafting | null => {
  const resolved =
    ingredients &&
    resolveIngredients(ingredients, (candidate) =>
      ingredientExists(version, candidate)
    );
  if (!factory || !resolved) return null;

  const facilityIds =
    factory === SELF_FACTORY
      ? [SELF_FACTORY]
      : (facilityMap(version).get(factory) ?? []);
  // The game does not list a recipe whose facility it does not have.
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/RecipeManager.cs
  return facilityIds.length === 0
    ? null
    : { facilityIds, ingredients: resolved };
};

export const thingCraftingOf = (
  version: GameVersion,
  { factory, components }: ThingRow
): Crafting | null =>
  craftingOf(version, factoryOf(factory), parseComponents(components));

const craftableIds = byVersion((version) => {
  const ids = new Set(
    realThings(version)
      .filter((row) => thingCraftingOf(version, row))
      .map(({ id }) => id)
  );
  // A weapon recipe makes one of the random weapons.
  if (WEAPON_RECIPE_IDS.some((id) => ids.has(id))) {
    for (const id of RANDOM_WEAPON_IDS) ids.add(id);
  }
  return ids;
});

/** Whether crafting can make the thing; processing does not count. */
export const isCraftable = (version: GameVersion, id: string): boolean =>
  craftableIds(version).has(id);
