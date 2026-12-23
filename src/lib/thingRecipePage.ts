// The recipes of a thing detail, from the side of the product and of the
// facility that crafts it.

import { all, GameVersion, hasTable } from './db';
import { resources, toLanguage } from './i18n-resources';
import { elementByAlias, elementById } from './models/element';
import {
  allThings,
  categoryById,
  categoryName,
  CategorySchema,
  isCategoryDescendantOf,
  langGeneralText,
  materialByAlias,
  materialName,
  RecipeRow,
  RecipeSchema,
  thingById,
  thingDisplayName,
  ThingRow,
} from './models/thing';
import { craftNumOf, formatDisassembleChance } from './thingDisassemble';
import {
  crafterOf,
  crafterProductOf,
  craftSkillsOf,
  factoriesMadeBy,
  factoryOf,
  parseComponents,
  parseCrafterIngredients,
  parseRecipeNum,
  RANDOM_WEAPON_IDS,
  RecipeCandidate,
  RecipeIngredient,
  RecipeQuantity,
  resolveIngredients,
  SELF_FACTORY,
  WEAPON_RECIPE_IDS,
} from './thingRecipe';

// A link to a thing or to a category page, or a text without a link.
export interface ThingRecipeTarget {
  kind: 'thing' | 'category' | 'text';
  id: string;
  name: string;
}

export interface ThingRecipeIngredient {
  optional: boolean;
  count: number;
  // Any one of them.
  candidates: ThingRecipeTarget[];
}

// One of the things that a recipe with a random product can give.
export interface ThingRecipeOutcome {
  target: ThingRecipeTarget;
  // Such as "20.0%".
  chance: string;
}

export interface ThingRecipe {
  // Any one of them.
  facilities: ThingRecipeTarget[];
  // The name of the product when the recipe fixes its material.
  variant: string | null;
  // Empty unless the product is random.
  outcomes: ThingRecipeOutcome[];
  // Such as "×40" or "×2+"; empty for a single one.
  quantity: string;
  ingredients: ThingRecipeIngredient[];
}

export interface ThingCraftable {
  // null when the recipe only names what it is drawn from.
  product: ThingRecipeTarget | null;
  // The level of a crafted thing, which the list is sorted by; null for a
  // processing recipe.
  level: number | null;
  outcomes: ThingRecipeOutcome[];
  quantity: string;
  ingredients: ThingRecipeIngredient[];
}

// Crafting is from the components column of things.csv, processing from
// recipes.csv.
export interface ByRecipeKind<T> {
  crafting: T[];
  processing: T[];
}

// The element of hand crafting (ActQuickCraft).
const QUICK_CRAFT_ELEMENT_ID = '6012';

const recipeBuilder = (
  version: GameVersion,
  locale: string,
  pageIds: ReadonlySet<string>
) => {
  const t = resources[toLanguage(locale)].thing;
  const recipeRows = hasTable(version, 'recipes')
    ? all(version, 'recipes', RecipeSchema).filter(
        (row) => !row.tag.split(',').includes('debug')
      )
    : [];

  const exists = ({ id, category }: RecipeCandidate): boolean =>
    category
      ? categoryById(version, id) !== undefined
      : thingById(version, id) !== undefined;

  // As the game writes a material: "丸太(炭)".
  const withMaterial = (name: string, tag: string): string => {
    // "gelatin" is a race tag, which the game draws with the material jelly.
    // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/UIDragGridInfo.cs
    const alias = tag === 'gelatin' ? 'jelly' : tag;
    const material = materialByAlias(version, alias);
    const text =
      langGeneralText(version, `tag_${alias}`, locale) ||
      (material ? materialName(material, locale) : alias);
    return `${name}(${text})`;
  };

  const target = ({
    id,
    category,
    tag,
  }: RecipeCandidate): ThingRecipeTarget => {
    let kind: ThingRecipeTarget['kind'] = 'text';
    let name = id;
    if (category) {
      const row = categoryById(version, id);
      const plain = row ? categoryName(row, locale) : id;
      name =
        langGeneralText(version, 'ingCat', locale, plain) ||
        t.recipeCategory.replace('{{name}}', () => plain);
      if (pageIds.has(id)) kind = 'category';
    } else {
      const row = thingById(version, id);
      if (row) {
        name = thingDisplayName(version, row, locale);
        kind = 'thing';
      }
    }
    if (tag) name = withMaterial(name, tag);
    return { kind, id, name };
  };

  const ingredientsOf = (
    ingredients: RecipeIngredient[]
  ): ThingRecipeIngredient[] =>
    ingredients.map((ingredient) => ({
      ...ingredient,
      candidates: ingredient.candidates.map(target),
    }));

  const quantityText = ({ count, kind }: RecipeQuantity): string => {
    if (kind === 'fixed') return count === 1 ? '' : `×${count}`;
    const template =
      kind === 'random' ? t.recipeRandomAtLeast : t.recipeAtLeast;
    return template.replace('{{count}}', `${count}`);
  };

  const outcome = (id: string, chance: number): ThingRecipeOutcome => ({
    target: target({ id, category: false }),
    chance: formatDisassembleChance(chance),
  });

  // A weapon that the version does not have keeps its share of the chance.
  const weaponOutcomes = (): ThingRecipeOutcome[] =>
    RANDOM_WEAPON_IDS.filter((id) => thingById(version, id) !== undefined).map(
      (id) => outcome(id, 1 / RANDOM_WEAPON_IDS.length)
    );

  // SpawnList draws by the chance among the things of the category itself,
  // without its descendants, leaving out those with no chance.
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/SpawnList.cs
  const isDrawnFrom = (row: ThingRow, categoryId: string): boolean =>
    row.category === categoryId && row.chance > 0;

  const categoryOutcomes = (categoryId: string): ThingRecipeOutcome[] => {
    const drawn = allThings(version).filter((row) =>
      isDrawnFrom(row, categoryId)
    );
    const total = drawn.reduce((sum, row) => sum + row.chance, 0);
    return drawn.map((row) => outcome(row.id, row.chance / total));
  };

  const thingRecipe = (row: ThingRow) => {
    const factory = factoryOf(row.factory);
    const parsed = parseComponents(row.components);
    const ingredients = parsed && resolveIngredients(parsed, exists);
    if (!factory || !ingredients) return null;

    return {
      factory,
      outcomes: WEAPON_RECIPE_IDS.includes(row.id) ? weaponOutcomes() : [],
      quantity: quantityText({ count: craftNumOf(row), kind: 'fixed' }),
      ingredients: ingredientsOf(ingredients),
    };
  };

  const dyeCategoryIds = all(version, 'categories', CategorySchema)
    .filter((category) => category.tag.split(',').includes('dye'))
    .map((category) => category.id);

  const crafterRecipe = (row: RecipeRow, numIng: number) => {
    const product = crafterProductOf(row.type, row.thing);
    const ingredients = resolveIngredients(
      parseCrafterIngredients(
        [row.ing1, row.ing2].slice(0, numIng),
        dyeCategoryIds
      ),
      exists
    );
    if (!product || !ingredients) return null;

    // A category as the product means that one of its things is drawn.
    const outcomes = product.category ? categoryOutcomes(product.id) : [];
    if (product.category ? outcomes.length === 0 : !exists(product)) {
      return null;
    }

    const productTarget = product.category ? null : target(product);
    const variant =
      productTarget && product.material
        ? withMaterial(productTarget.name, product.material)
        : null;

    return {
      product:
        productTarget && variant
          ? { ...productTarget, name: variant }
          : productTarget,
      variant,
      outcomes,
      // The number of talismans follows the charges of the spellbook, and is
      // at least 1 (TraitCrafter.Craft).
      quantity: quantityText(
        row.type === 'Talisman'
          ? { count: 1, kind: 'atLeast' }
          : parseRecipeNum(row.num)
      ),
      ingredients: ingredientsOf(ingredients),
    };
  };

  // The things that can craft the factory, the one with the factory's own id
  // first.
  const facilitiesOf = (factory: string): ThingRow[] =>
    allThings(version)
      .filter((thing) =>
        factoriesMadeBy(thing.id, thing.trait).includes(factory)
      )
      .sort((a, b) => Number(b.id === factory) - Number(a.id === factory));

  const thingTarget = ({ id }: { id: string }): ThingRecipeTarget =>
    target({ id, category: false });

  const craftingFacilities = (factory: string): ThingRecipeTarget[] =>
    factory === SELF_FACTORY
      ? [selfTarget()]
      : facilitiesOf(factory).map(thingTarget);

  const selfTarget = (): ThingRecipeTarget => ({
    kind: 'text',
    id: SELF_FACTORY,
    name:
      elementById(version, QUICK_CRAFT_ELEMENT_ID)?.name(locale) ||
      t.recipeSelf,
  });

  const craftingRecipeOf = (row: ThingRow): ThingRecipe[] => {
    const recipe = thingRecipe(row);
    if (!recipe) return [];

    const facilities = craftingFacilities(recipe.factory);
    // The game does not list a recipe whose facility it does not have.
    // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/RecipeManager.cs
    return facilities.length > 0
      ? [
          {
            facilities,
            variant: null,
            outcomes: recipe.outcomes,
            quantity: recipe.quantity,
            ingredients: recipe.ingredients,
          },
        ]
      : [];
  };

  const recipesOf = (row: ThingRow): ByRecipeKind<ThingRecipe> => {
    const weaponRecipes = RANDOM_WEAPON_IDS.includes(row.id)
      ? allThings(version).filter((thing) =>
          WEAPON_RECIPE_IDS.includes(thing.id)
        )
      : [];
    const crafting = [row, ...weaponRecipes].flatMap(craftingRecipeOf);

    const processing = recipeRows.flatMap((recipeRow) => {
      const product = crafterProductOf(recipeRow.type, recipeRow.thing);
      const gives =
        product &&
        (product.category
          ? isDrawnFrom(row, product.id)
          : product.id === row.id);
      if (!gives) return [];

      const crafters = allThings(version).filter(
        (thing) => crafterOf(thing.trait)?.factory === recipeRow.factory
      );
      const numIng = crafters[0] && crafterOf(crafters[0].trait)?.numIng;
      if (!numIng) return [];

      const recipe = crafterRecipe(recipeRow, numIng);
      return recipe
        ? [
            {
              facilities: crafters.map(thingTarget),
              variant: recipe.variant,
              outcomes: recipe.outcomes,
              quantity: recipe.quantity,
              ingredients: recipe.ingredients,
            },
          ]
        : [];
    });

    return { crafting, processing };
  };

  const craftablesOf = (facility: ThingRow): ByRecipeKind<ThingCraftable> => {
    const factories = new Set(factoriesMadeBy(facility.id, facility.trait));
    // The game sorts by the required skill before the level, but a facility
    // needs a single one. Its sort is not stable, so the things of the same
    // level are put in the order of things.csv, which the game sorts them from.
    // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/LayerCraft.cs
    // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Recipe.cs
    const byLevel = [...allThings(version)].sort(
      (a, b) => a.LV - b.LV || a.__meta.defaultSortKey - b.__meta.defaultSortKey
    );
    const crafting = byLevel.flatMap((row) => {
      const factory = factoryOf(row.factory);
      if (!factory || !factories.has(factory)) return [];

      const recipe = thingRecipe(row);
      return recipe
        ? [
            {
              product: thingTarget(row),
              level: row.LV,
              outcomes: recipe.outcomes,
              quantity: recipe.quantity,
              ingredients: recipe.ingredients,
            },
          ]
        : [];
    });

    const crafter = crafterOf(facility.trait);
    const processing = crafter
      ? recipeRows.flatMap((row) => {
          if (row.factory !== crafter.factory) return [];

          const recipe = crafterRecipe(row, crafter.numIng);
          return recipe
            ? [
                {
                  product: recipe.product,
                  level: null,
                  outcomes: recipe.outcomes,
                  quantity: recipe.quantity,
                  ingredients: recipe.ingredients,
                },
              ]
            : [];
        })
      : [];

    return { crafting, processing };
  };

  const craftSkillOf = (
    facility: ThingRow,
    { crafting }: ByRecipeKind<ThingCraftable>
  ): string | undefined => {
    const dishes = crafting.map(({ product }) =>
      isCategoryDescendantOf(
        version,
        (product && thingById(version, product.id)?.category) || '',
        'meal'
      )
    );
    const names = craftSkillsOf(facility.trait, dishes).map(
      (alias) => elementByAlias(version, alias)?.name(locale) || alias
    );
    return names.join(t.recipeSeparator) || undefined;
  };

  return { recipesOf, craftablesOf, craftSkillOf };
};

/** pageIds are the ids of the categories that have a page. */
export const thingRecipesOf = (
  version: GameVersion,
  row: ThingRow,
  locale: string,
  pageIds: ReadonlySet<string>
): {
  recipes: ByRecipeKind<ThingRecipe>;
  craftables: ByRecipeKind<ThingCraftable>;
  craftSkill?: string;
} => {
  const { recipesOf, craftablesOf, craftSkillOf } = recipeBuilder(
    version,
    locale,
    pageIds
  );
  const craftables = craftablesOf(row);
  const craftSkill = craftSkillOf(row, craftables);
  return {
    recipes: recipesOf(row),
    craftables,
    ...(craftSkill && { craftSkill }),
  };
};
