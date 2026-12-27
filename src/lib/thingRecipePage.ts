// The recipes of a thing detail: those that make the thing, those that take
// it as an ingredient, and those of what it makes as a facility.

import { all, GameVersion, hasTable } from './db';
import { resources, toLanguage } from './i18n-resources';
import { elementByAlias, elementById } from './models/element';
import {
  allThings,
  byVersion,
  categoryById,
  categoryChain,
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
  traitName,
} from './models/thing';
import {
  Crafting,
  ingredientExists,
  realThings,
  thingCraftingOf,
} from './models/crafting';
import { allTiles, tileById, tileName } from './models/tile';
import { craftNumOf, formatDisassembleChance } from './thingDisassemble';
import {
  crafterOf,
  crafterProductOf,
  craftSkillsOf,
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

// A link to a thing, a tile or a category page, or a text without a link. A
// tile is linked as a thing.
export interface ThingRecipeTarget {
  kind: 'thing' | 'category' | 'text';
  id: string;
  name: string;
  // Set in the recipes that use the thing, on what the thing counts as.
  matched?: true;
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
  // null when the recipe only names what it is drawn from.
  product: ThingRecipeTarget | null;
  // The level of a crafted thing; null for a processing recipe.
  level: number | null;
  // Any one of them.
  facilities: ThingRecipeTarget[];
  // Empty unless the product is random.
  outcomes: ThingRecipeOutcome[];
  // Such as "×40" or "×2+"; empty for a single one.
  quantity: string;
  ingredients: ThingRecipeIngredient[];
}

// Crafting is from the components column of things.csv and the tile tables,
// processing from recipes.csv.
export interface ByRecipeKind<T> {
  crafting: T[];
  processing: T[];
}

// A recipe before its names are looked up, which is only done for those that
// the page shows.
interface RecipeEntry {
  product: RecipeCandidate | null;
  level: number | null;
  // SELF_FACTORY, or the ids of the things that can craft it.
  facilityIds: string[];
  outcomes: { id: string; chance: number }[];
  quantity: RecipeQuantity;
  ingredients: RecipeIngredient[];
  rejectsArtifacts?: true;
  takesArtifactsOnlyByName?: true;
  rejectsFishSlices?: true;
}

type CraftingEntry = RecipeEntry & { level: number };

// The element of hand crafting (ActQuickCraft).
const QUICK_CRAFT_ELEMENT_ID = '6012';

const recipeBuilder = (
  version: GameVersion,
  locale: string,
  pageIds: ReadonlySet<string>
) => {
  const t = resources[toLanguage(locale)].thing;
  const exists = (candidate: RecipeCandidate): boolean =>
    ingredientExists(version, candidate);
  const recipeRows = hasTable(version, 'recipes')
    ? all(version, 'recipes', RecipeSchema).filter(
        (row) => !row.tag.split(',').includes('debug')
      )
    : [];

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
      const tile = row ? undefined : tileById(version, id);
      if (row || tile) {
        name = row
          ? thingDisplayName(version, row, locale)
          : tileName(version, tile!, locale);
        kind = 'thing';
      }
    }
    if (tag) name = withMaterial(name, tag);
    return { kind, id, name };
  };

  const quantityText = ({ count, kind }: RecipeQuantity): string => {
    if (kind === 'fixed') return count === 1 ? '' : `×${count}`;
    const template =
      kind === 'random' ? t.recipeRandomAtLeast : t.recipeAtLeast;
    return template.replace('{{count}}', `${count}`);
  };

  // A weapon that the version does not have keeps its share of the chance.
  const weaponOutcomes = (): RecipeEntry['outcomes'] =>
    RANDOM_WEAPON_IDS.filter((id) => thingById(version, id) !== undefined).map(
      (id) => ({ id, chance: 1 / RANDOM_WEAPON_IDS.length })
    );

  // SpawnList draws by the chance among the things of the category itself,
  // without its descendants, leaving out those with no chance.
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/SpawnList.cs
  const isDrawnFrom = (row: ThingRow, categoryId: string): boolean =>
    row.category === categoryId && row.chance > 0;

  const categoryOutcomes = (categoryId: string): RecipeEntry['outcomes'] => {
    const drawn = allThings(version).filter((row) =>
      isDrawnFrom(row, categoryId)
    );
    const total = drawn.reduce((sum, row) => sum + row.chance, 0);
    return drawn.map((row) => ({ id: row.id, chance: row.chance / total }));
  };

  const craftingEntry = (
    id: string,
    level: number,
    { facilityIds, ingredients }: Crafting,
    quantity: number
  ): CraftingEntry => ({
    product: { id, category: false },
    level,
    // Crafting takes an artifact without the tag allowIngredient only as an
    // ingredient that names its own id (Card.IsExcludeFromCraft).
    // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Card.cs
    takesArtifactsOnlyByName: true,
    facilityIds,
    outcomes: WEAPON_RECIPE_IDS.includes(id) ? weaponOutcomes() : [],
    quantity: { count: quantity, kind: 'fixed' },
    ingredients,
  });

  // In the order of the tile tables.
  const tileEntries = (): CraftingEntry[] =>
    allTiles(version).map((tile) =>
      craftingEntry(tile.id, tile.row.LV, tile, 1)
    );

  const thingEntries = (): CraftingEntry[] =>
    realThings(version).flatMap((row) => {
      const crafting = thingCraftingOf(version, row);
      return crafting
        ? [craftingEntry(row.id, row.LV, crafting, craftNumOf(row))]
        : [];
    });

  // The game sorts by the required skill before the level, but a facility needs
  // a single one. Its sort is not stable, so the recipes of the same level are
  // left in the order that the game registers and then sorts them from.
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/LayerCraft.cs
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Recipe.cs
  const craftingEntries = (tiles: CraftingEntry[]): CraftingEntry[] =>
    [...thingEntries(), ...tiles].sort((a, b) => a.level - b.level);

  const dyeCategoryIds = all(version, 'categories', CategorySchema)
    .filter((category) => category.tag.split(',').includes('dye'))
    .map((category) => category.id);

  // The crafting tools of each factory. The number of ingredients is that of
  // the first one.
  const craftersByFactory = new Map<string, { id: string; numIng: number }[]>();
  for (const { id, trait } of realThings(version)) {
    const crafter = crafterOf(trait);
    if (!crafter) continue;
    craftersByFactory.set(crafter.factory, [
      ...(craftersByFactory.get(crafter.factory) ?? []),
      { id, numIng: crafter.numIng },
    ]);
  }

  const processingEntry = (row: RecipeRow): RecipeEntry[] => {
    const crafters = craftersByFactory.get(row.factory);
    const product = crafterProductOf(row.type, row.thing);
    if (!crafters || !product) return [];

    const ingredients = resolveIngredients(
      parseCrafterIngredients(
        [row.ing1, row.ing2].slice(0, crafters[0].numIng),
        dyeCategoryIds
      ),
      exists
    );
    if (!ingredients) return [];

    // A category as the product means that one of its things is drawn.
    const outcomes = product.category ? categoryOutcomes(product.id) : [];
    if (product.category ? outcomes.length === 0 : !exists(product)) return [];

    return [
      {
        product: product.category
          ? null
          : {
              id: product.id,
              category: false,
              ...(product.material && { tag: product.material }),
            },
        level: null,
        // No crafting tool takes a slice of fish (TraitCrafter.IsIngredient).
        // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/TraitCrafter.cs
        rejectsFishSlices: true,
        // No rune mold takes an artifact (TraitRuneMold.IsIngredient).
        // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/TraitRuneMold.cs
        ...(row.factory === 'RuneMold' && { rejectsArtifacts: true as const }),
        facilityIds: crafters.map(({ id }) => id),
        outcomes,
        // The number of talismans follows the charges of the spellbook, and is
        // at least 1 (TraitCrafter.Craft).
        quantity:
          row.type === 'Talisman'
            ? { count: 1, kind: 'atLeast' }
            : parseRecipeNum(row.num),
        ingredients,
      },
    ];
  };

  const processingEntries = (): RecipeEntry[] =>
    recipeRows.flatMap(processingEntry);

  const thingTarget = (id: string): ThingRecipeTarget =>
    target({ id, category: false });

  const selfTarget = (): ThingRecipeTarget => ({
    kind: 'text',
    id: SELF_FACTORY,
    name:
      elementById(version, QUICK_CRAFT_ELEMENT_ID)?.name(locale) ||
      t.recipeSelf,
  });

  const recipeOf = (
    entry: RecipeEntry,
    matches: (candidate: RecipeCandidate, entry: RecipeEntry) => boolean = () =>
      false
  ): ThingRecipe => ({
    product: entry.product && target(entry.product),
    level: entry.level,
    facilities: entry.facilityIds.map((id) =>
      id === SELF_FACTORY ? selfTarget() : thingTarget(id)
    ),
    outcomes: entry.outcomes.map(({ id, chance }) => ({
      target: thingTarget(id),
      chance: formatDisassembleChance(chance),
    })),
    quantity: quantityText(entry.quantity),
    ingredients: entry.ingredients.map((ingredient) => ({
      ...ingredient,
      candidates: ingredient.candidates.map((candidate) => ({
        ...target(candidate),
        ...(matches(candidate, entry) && { matched: true as const }),
      })),
    })),
  });

  const craftSkillOf = (
    facility: ThingRow,
    crafting: ThingRecipe[]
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
    return names.join(t.craftSkillSeparator) || undefined;
  };

  const recipeLists = () => {
    const entries: ByRecipeKind<RecipeEntry> = {
      crafting: craftingEntries(tileEntries()),
      processing: processingEntries(),
    };
    const listed = (
      includes: (entry: RecipeEntry) => boolean,
      matches?: (candidate: RecipeCandidate, entry: RecipeEntry) => boolean
    ): ByRecipeKind<ThingRecipe> => ({
      crafting: entries.crafting
        .filter(includes)
        .map((entry) => recipeOf(entry, matches)),
      processing: entries.processing
        .filter(includes)
        .map((entry) => recipeOf(entry, matches)),
    });
    const makes = (id: string): ByRecipeKind<ThingRecipe> =>
      listed(
        ({ product, outcomes }) =>
          product?.id === id || outcomes.some((outcome) => outcome.id === id)
      );
    return { listed, makes };
  };

  const thingRecipes = (row: ThingRow) => {
    const { listed, makes } = recipeLists();

    const categoryIds = new Set(
      categoryChain(version, row.category).map(({ id }) => id)
    );
    // A thing of quality 4 is always of the rarity Artifact (Card.cs).
    const artifact = row.quality === 4;
    const allowed = row.tag.split(',').includes('allowIngredient');
    const countsAs = (
      { id, category, any }: RecipeCandidate,
      { takesArtifactsOnlyByName }: RecipeEntry
    ): boolean => {
      // "any" of the dye maker leaves out the dye itself and artifacts
      // (TraitCrafter.IsIngredient).
      if (any && (artifact || row.id === 'dye')) return false;
      // An ingredient also takes the things whose _origin it is.
      // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Props.cs
      // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/TraitCrafter.cs
      if (!category && id === row.id) return true;
      if (artifact && !allowed && takesArtifactsOnlyByName) return false;
      return category ? categoryIds.has(id) : id === row._origin;
    };
    const fishSlice = traitName(row) === 'FoodFishSlice';
    const takes = (entry: RecipeEntry): boolean =>
      !(artifact && entry.rejectsArtifacts) &&
      !(fishSlice && entry.rejectsFishSlices) &&
      entry.ingredients.some(({ candidates }) =>
        candidates.some((candidate) => countsAs(candidate, entry))
      );

    const craftables = listed(({ facilityIds }) =>
      facilityIds.includes(row.id)
    );
    const craftSkill = craftSkillOf(row, craftables.crafting);
    return {
      recipes: makes(row.id),
      uses: listed(takes, countsAs),
      craftables,
      ...(craftSkill && { craftSkill }),
    };
  };

  return {
    thingRecipes,
    makes: (id: string) => recipeLists().makes(id),
    processingEntries,
  };
};

// The entries do not depend on the locale or on the pages.
const processableIds = byVersion(
  (version) =>
    new Set(
      recipeBuilder(version, 'ja', new Set())
        .processingEntries()
        .flatMap(({ product, outcomes }) => [
          ...(product ? [product.id] : []),
          ...outcomes.map(({ id }) => id),
        ])
    )
);

/** Whether processing can make the thing, as one of a random product too. */
export const isProcessable = (version: GameVersion, id: string): boolean =>
  processableIds(version).has(id);

/** pageIds are the ids of the categories that have a page. */
export const thingRecipesOf = (
  version: GameVersion,
  row: ThingRow,
  locale: string,
  pageIds: ReadonlySet<string>
): {
  recipes: ByRecipeKind<ThingRecipe>;
  uses: ByRecipeKind<ThingRecipe>;
  craftables: ByRecipeKind<ThingRecipe>;
  craftSkill?: string;
} => recipeBuilder(version, locale, pageIds).thingRecipes(row);

/** The recipes that make the tile. */
export const tileRecipesOf = (
  version: GameVersion,
  id: string,
  locale: string,
  pageIds: ReadonlySet<string>
): ByRecipeKind<ThingRecipe> =>
  recipeBuilder(version, locale, pageIds).makes(id);
