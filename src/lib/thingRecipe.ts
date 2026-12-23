// The two kinds of recipes: the factory and components columns of things.csv,
// and recipes.csv for the crafting tools.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/RecipeManager.cs
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/RecipeSource.cs
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/TraitCrafter.cs

export interface RecipeCandidate {
  id: string;
  category: boolean;
  // The material or the race tag that the ingredient has to have.
  tag?: string;
  // Set on the categories that "any" expands to, which do not take every thing
  // in them.
  any?: true;
}

export interface RecipeIngredient {
  optional: boolean;
  count: number;
  // Any one of them.
  candidates: RecipeCandidate[];
}

/** The factory of hand crafting, which needs no facility. */
export const SELF_FACTORY = 'self';

const UNCRAFTABLE_FACTORIES = new Set(['', 'x', 'none', 'None']);

/** Only the first element of the factory column counts. */
export const factoryOf = (factory: string): string | null => {
  const [first] = factory.split(',');
  return UNCRAFTABLE_FACTORIES.has(first) ? null : first;
};

const candidateOf = (
  id: string,
  category: boolean,
  tag: string | undefined
): RecipeCandidate => ({ id, category, ...(tag && { tag }) });

/**
 * The components column: the ingredients are separated by "," and their
 * alternatives by "|". The prefixes, "@tag" and "/count" of the first
 * alternative are those of the whole ingredient. The prefix "$" (the
 * ingredient gives the color) does not matter here. null for an empty column
 * or one that starts with "-".
 */
export const parseComponents = (
  components: string
): RecipeIngredient[] | null => {
  if (components === '' || components.startsWith('-')) return null;

  return components.split(',').map((text) => {
    const [first, ...others] = text.split('|');
    const prefix = /^[$#+]*/.exec(first)![0];
    const [idAndTag, count] = first.slice(prefix.length).split('/');
    const [id, tag] = idAndTag.split('@');
    const category = prefix.includes('#');
    return {
      optional: prefix.includes('+'),
      count: count === undefined ? 1 : Number(count),
      candidates: [id, ...others].map((candidate) =>
        candidateOf(candidate, category, tag)
      ),
    };
  });
};

/**
 * The components of a block, a floor, a floor decoration or a map object. The
 * game takes one log for an empty column or "-" (RecipeSource.GetIngredients).
 * https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/RecipeSource.cs
 */
export const parseTileComponents = (components: string): RecipeIngredient[] =>
  parseComponents(components === '' ? 'log' : components) ??
  parseComponents('log')!;

/**
 * Drops the candidates that do not exist. null when a required ingredient has
 * none left, as in the recipe of window, whose component is a missing id.
 */
export const resolveIngredients = (
  ingredients: RecipeIngredient[],
  exists: (candidate: RecipeCandidate) => boolean
): RecipeIngredient[] | null => {
  const resolved = ingredients.map((ingredient) => ({
    ...ingredient,
    candidates: ingredient.candidates.filter(exists),
  }));
  const missing = resolved.some(
    ({ optional, candidates }) => !optional && candidates.length === 0
  );
  return missing
    ? null
    : resolved.filter(({ candidates }) => candidates.length > 0);
};

// The overrides of Trait.Contains(RecipeSource), by the first element of the
// trait column. TraitOven has none, but the game compares the _origin of a
// derived thing. The older versions do not have that column, so oven is taken as
// an addition for 467 and 469, which are derived from it.
const REPLACED_FACTORIES = new Map([
  ['AlchemyBench', ['tool_alchemy']],
  ['BBQ', ['bonfire', 'bbq']],
  ['Cauldron', ['cauldron', 'camppot']],
  ['Hearth', ['bonfire']],
  ['Loom', ['loom']],
  ['ToolSculpture', ['factory_sculpture']],
]);

const ADDED_FACTORIES = new Map([
  [
    'CookingStove',
    [
      'camppot',
      'mixer',
      'bbq',
      'bonfire',
      'chopper',
      'oven',
      'stove',
      'cauldron',
    ],
  ],
  ['Mixer', ['mixer']],
  ['Oven', ['oven']],
  ['Stove', ['camppot']],
]);

const traitNameOf = (trait: string): string => trait.split(',')[0];

/**
 * The factories of things.csv whose recipes the thing can craft. id is the
 * _origin of a derived thing, and its own id otherwise.
 */
export const factoriesMadeBy = (id: string, trait: string): string[] => {
  const name = traitNameOf(trait);
  return (
    REPLACED_FACTORIES.get(name) ?? [
      ...new Set([id, ...(ADDED_FACTORIES.get(name) ?? [])]),
    ]
  );
};

export interface Crafter {
  // The factory column of recipes.csv.
  factory: string;
  // How many of the ing columns the crafter reads.
  numIng: number;
}

// TraitCrafter.IdSource and numIng, by the first element of the trait column.
// The crafters whose product depends on what is put in (Grindstone,
// BarrelMaker, ScratchMachine, Incubator and RollingFortune) are left out.
const CRAFTERS = new Map<string, Crafter>(
  (
    [
      ['Mill', 'Mill', 2],
      ['WoodMill', 'WoodMill', 2],
      ['RationMaker', 'RationMaker', 2],
      ['DyeMaker', 'DyeMaker', 2],
      ['ToolTalisman', 'Talisman', 2],
      ['Spinner', 'Spinner', 1],
      ['SawMill', 'SawMill', 1],
      ['StoneCutter', 'StoneCutter', 1],
      ['GemCutter', 'GemCutter', 1],
      ['Kiln', 'Kiln', 1],
      ['Smelter', 'Smelter', 1],
      ['Butcher', 'Butcher', 1],
      ['Sculpture', 'Sculpture', 1],
      ['RuneMold', 'RuneMold', 1],
      ['RuneMoldEarth', 'RuneMold', 1],
      ['RuneMoldSun', 'RuneMold', 1],
      ['RuneMoldMana', 'RuneMold', 1],
    ] as const
  ).map(([trait, factory, numIng]) => [trait, { factory, numIng }])
);

export const crafterOf = (trait: string): Crafter | undefined =>
  CRAFTERS.get(traitNameOf(trait));

const ANY_DYE = 'any';

/**
 * The ing columns of recipes.csv: each column is an ingredient and "," separates
 * its alternatives, unlike the components column.
 */
export const parseCrafterIngredients = (
  columns: string[],
  dyeCategoryIds: string[]
): RecipeIngredient[] =>
  columns
    .filter((column) => column !== '')
    .map((column) => ({
      optional: false,
      count: 1,
      candidates: column.split(',').flatMap((text) => {
        if (text === ANY_DYE) {
          return dyeCategoryIds.map((id) => ({
            ...candidateOf(id, true, undefined),
            any: true as const,
          }));
        }
        const [id, tag] = text.replace(/^#/, '').split('@');
        return [candidateOf(id, text.startsWith('#'), tag)];
      }),
    }));

export interface CrafterProduct {
  id: string;
  // A category when the product is picked from it at random.
  category: boolean;
  // The alias of the material that the product is made of.
  material?: string;
}

// The types of TraitCrafter.Craft that leave the thing column empty.
const PRODUCTS_BY_TYPE = new Map<string, CrafterProduct>([
  ['SeedWork', { id: 'seed', category: false }],
  ['Talisman', { id: 'talisman', category: false }],
  ['RuneMold', { id: 'rune', category: false }],
  ['Butcher', { id: 'bodyparts', category: true }],
]);

export const crafterProductOf = (
  type: string,
  thing: string
): CrafterProduct | null => {
  if (thing === '') return PRODUCTS_BY_TYPE.get(type) ?? null;

  const [id, material] = thing.split('%');
  return { id, category: false, ...(material && { material }) };
};

export interface RecipeQuantity {
  count: number;
  // "atLeast" and "random" have count as the minimum; a random number is
  // drawn each time.
  kind: 'fixed' | 'atLeast' | 'random';
}

// The range of r(n) is not in the decompiled code, so only the minimum of
// "k+r(n)" is read.
export const parseRecipeNum = (num: string): RecipeQuantity => ({
  count: Number.parseInt(num, 10) || 1,
  kind: num.includes('r(') ? 'random' : 'fixed',
});

// RecipeCard.Craft makes one of the weapons, each as likely as the others,
// instead of these things.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/RecipeCard.cs
export const WEAPON_RECIPE_IDS = [
  'weapon_wood',
  'weapon_stone',
  'weapon_anvil',
];

export const RANDOM_WEAPON_IDS = [
  'dagger',
  'sword',
  'axe_hand',
  'blunt_club',
  'spear',
  'staff_long',
];

// TraitCrafter and its subclasses, by the first element of the trait column.
const CRAFTER_TRAITS = new Set([
  'AlchemyBench',
  'Anvil',
  'BBQ',
  'BarrelMaker',
  'Butcher',
  'Cauldron',
  'Chopper',
  'CookerMicrowave',
  'CookingPot',
  'CookingStove',
  'DyeMaker',
  'EspressoMachine',
  'GemCutter',
  'Grindstone',
  'Hearth',
  'Incubator',
  'Kiln',
  'Loom',
  'Mill',
  'Mixer',
  'Oven',
  'RationMaker',
  'RollingFortune',
  'RuneMold',
  'RuneMoldEarth',
  'RuneMoldMana',
  'RuneMoldSun',
  'SawMill',
  'ScratchMachine',
  'Sculpture',
  'Smelter',
  'Spinner',
  'StoneCutter',
  'Stove',
  'ToolAlchemy',
  'ToolSculpture',
  'ToolTalisman',
  'ToolWrite',
  'WoodMill',
  'Workbench',
  'WorkbenchFuel',
]);

/**
 * The element aliases of the skills that a facility or a crafting tool uses
 * (TraitCrafter.IDReqEle); empty for anything else. dishes tells whether each
 * thing that it crafts is a dish, which only TraitCauldron looks at.
 * https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/TraitCrafter.cs
 * https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/TraitCauldron.cs
 */
export const craftSkillsOf = (trait: string, dishes: boolean[]): string[] => {
  const [name, param = 'handicraft'] = trait.split(',');
  if (!CRAFTER_TRAITS.has(name)) return [];
  if (name === 'DyeMaker') return ['alchemy'];
  if (name !== 'Cauldron' || dishes.length === 0) return [param];
  return [...new Set(dishes.map((dish) => (dish ? 'cooking' : param)))];
};
