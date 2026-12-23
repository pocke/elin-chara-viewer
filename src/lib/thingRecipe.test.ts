import { describe, expect, it } from 'vitest';
import {
  crafterOf,
  crafterProductOf,
  craftSkillsOf,
  factoriesMadeBy,
  factoryOf,
  parseComponents,
  parseTileComponents,
  parseCrafterIngredients,
  parseRecipeNum,
  resolveIngredients,
} from './thingRecipe';

const thing = (id: string, tag?: string) => ({
  id,
  category: false,
  ...(tag && { tag }),
});
const category = (id: string, tag?: string) => ({
  ...thing(id, tag),
  category: true,
});
const anyOf = (id: string) => ({ ...category(id), any: true });
const ingredient = (
  candidates: ReturnType<typeof thing>[],
  count = 1,
  optional = false
) => ({ optional, count, candidates });

describe('factoryOf', () => {
  it('is the first element of the column', () => {
    expect(factoryOf('oven,stove')).toBe('oven');
    expect(factoryOf('self')).toBe('self');
  });

  it('is null for a thing that cannot be crafted', () => {
    for (const factory of ['', 'x', 'none', 'None']) {
      expect(factoryOf(factory)).toBeNull();
    }
  });
});

describe('parseTileComponents', () => {
  it.each(['', '-'])('takes one log for "%s"', (components) => {
    expect(parseTileComponents(components)).toEqual(parseComponents('log'));
  });
});

describe('parseComponents', () => {
  it('is null for an empty column or one that starts with "-"', () => {
    expect(parseComponents('')).toBeNull();
    expect(parseComponents('-')).toBeNull();
    expect(parseComponents('-,ingot')).toBeNull();
  });

  it('reads the alternatives and the count of an ingredient', () => {
    expect(parseComponents('grass/4|fiber|texture,string')).toEqual([
      ingredient([thing('grass'), thing('fiber'), thing('texture')], 4),
      ingredient([thing('string')]),
    ]);
  });

  it('makes every alternative a category after #', () => {
    expect(parseComponents('#meat|bodyparts')).toEqual([
      ingredient([category('meat'), category('bodyparts')]),
    ]);
  });

  it('reads stacked prefixes and drops the mark of the color', () => {
    expect(parseComponents('+#herb,$texture/2,+$x')).toEqual([
      ingredient([category('herb')], 1, true),
      ingredient([thing('texture')], 2),
      ingredient([thing('x')], 1, true),
    ]);
  });

  it('applies the material tag to every alternative', () => {
    expect(parseComponents('log@carbone/8,a@ice|b')).toEqual([
      ingredient([thing('log', 'carbone')], 8),
      ingredient([thing('a', 'ice'), thing('b', 'ice')]),
    ]);
  });
});

describe('resolveIngredients', () => {
  const exists = ({ id }: { id: string }) => id !== 's';

  it('drops the alternatives that do not exist', () => {
    expect(resolveIngredients(parseComponents('s|a')!, exists)).toEqual([
      ingredient([thing('a')]),
    ]);
  });

  it('is null when a required ingredient has no alternative left', () => {
    expect(resolveIngredients(parseComponents('a,s')!, exists)).toBeNull();
  });

  it('drops an optional ingredient that has no alternative left', () => {
    expect(resolveIngredients(parseComponents('a,+s')!, exists)).toEqual([
      ingredient([thing('a')]),
    ]);
  });
});

describe('factoriesMadeBy', () => {
  it('is its own id by default', () => {
    expect(factoriesMadeBy('workbench', 'Workbench')).toEqual(['workbench']);
  });

  it('replaces its id for some traits', () => {
    expect(factoriesMadeBy('factory_alchemy', 'AlchemyBench,a')).toEqual([
      'tool_alchemy',
    ]);
    expect(factoriesMadeBy('takomaker', 'BBQ,cooking')).toEqual([
      'bonfire',
      'bbq',
    ]);
    expect(factoriesMadeBy('cauldron_dark', 'Cauldron')).toEqual([
      'cauldron',
      'camppot',
    ]);
    expect(factoriesMadeBy('fireplace', 'Hearth')).toEqual(['bonfire']);
    expect(factoriesMadeBy('x', 'Loom')).toEqual(['loom']);
    expect(factoriesMadeBy('x', 'ToolSculpture')).toEqual([
      'factory_sculpture',
    ]);
  });

  it('is its own id for a trait that is a key of every object', () => {
    expect(factoriesMadeBy('x', 'constructor')).toEqual(['x']);
    expect(crafterProductOf('constructor', '')).toBeNull();
  });

  it('adds to its id for the other traits', () => {
    expect(factoriesMadeBy('mixer2', 'Mixer')).toEqual(['mixer2', 'mixer']);
    expect(factoriesMadeBy('stove', 'Stove')).toEqual(['stove', 'camppot']);
    expect(factoriesMadeBy('467', 'Oven')).toEqual(['467', 'oven']);
    expect(factoriesMadeBy('cooking_stove', 'CookingStove')).toEqual([
      'cooking_stove',
      'camppot',
      'mixer',
      'bbq',
      'bonfire',
      'chopper',
      'oven',
      'stove',
      'cauldron',
    ]);
  });
});

describe('crafterOf', () => {
  it('is the factory of recipes.csv and the number of ingredients', () => {
    expect(crafterOf('Mill,cooking')).toEqual({ factory: 'Mill', numIng: 2 });
    expect(crafterOf('ToolTalisman')).toEqual({
      factory: 'Talisman',
      numIng: 2,
    });
    expect(crafterOf('RuneMoldSun')).toEqual({
      factory: 'RuneMold',
      numIng: 1,
    });
  });

  it('is nothing for a crafter whose product is not fixed', () => {
    expect(crafterOf('Grindstone')).toBeUndefined();
    expect(crafterOf('Workbench')).toBeUndefined();
  });
});

describe('parseCrafterIngredients', () => {
  it('reads the columns as ingredients and the commas as alternatives', () => {
    expect(
      parseCrafterIngredients(['wheat,#grain', 'meat@gelatin'], [])
    ).toEqual([
      ingredient([thing('wheat'), category('grain')]),
      ingredient([thing('meat', 'gelatin')]),
    ]);
  });

  it('keeps two slots of the same ingredient', () => {
    expect(parseCrafterIngredients(['wheat', 'wheat'], [])).toHaveLength(2);
  });

  it('expands any to the categories of the dye', () => {
    expect(parseCrafterIngredients(['any'], ['resource', 'junk'])).toEqual([
      ingredient([anyOf('resource'), anyOf('junk')]),
    ]);
  });
});

describe('crafterProductOf', () => {
  it('splits the material off the thing', () => {
    expect(crafterProductOf('Resource', 'log%carbone')).toEqual({
      category: false,
      id: 'log',
      material: 'carbone',
    });
  });

  it('follows the type when the thing is empty', () => {
    expect(crafterProductOf('SeedWork', '')).toEqual(thing('seed'));
    expect(crafterProductOf('Talisman', '')).toEqual(thing('talisman'));
    expect(crafterProductOf('RuneMold', '')).toEqual(thing('rune'));
    expect(crafterProductOf('Butcher', '')).toEqual(category('bodyparts'));
    expect(crafterProductOf('Grind', '')).toBeNull();
  });
});

describe('parseRecipeNum', () => {
  it('reads a fixed number and the minimum of a random one', () => {
    expect(parseRecipeNum('20')).toEqual({ count: 20, kind: 'fixed' });
    expect(parseRecipeNum('4+r(2)')).toEqual({ count: 4, kind: 'random' });
  });

  it('is random only with r()', () => {
    expect(parseRecipeNum('r(3)')).toEqual({ count: 1, kind: 'random' });
    expect(parseRecipeNum('2+1')).toEqual({ count: 2, kind: 'fixed' });
  });
});

describe('craftSkillsOf', () => {
  it('is the parameter of the trait of a crafter', () => {
    expect(craftSkillsOf('Workbench,carpentry', [])).toEqual(['carpentry']);
    expect(craftSkillsOf('Workbench', [])).toEqual(['handicraft']);
    expect(craftSkillsOf('ToolWrite,reading', [])).toEqual(['reading']);
  });

  it('is alchemy for the dye maker', () => {
    expect(craftSkillsOf('DyeMaker', [])).toEqual(['alchemy']);
  });

  it('follows what a cauldron makes', () => {
    expect(craftSkillsOf('Cauldron,alchemy', [true, true])).toEqual([
      'cooking',
    ]);
    expect(craftSkillsOf('Cauldron,alchemy', [false, true, false])).toEqual([
      'alchemy',
      'cooking',
    ]);
    expect(craftSkillsOf('Cauldron,alchemy', [])).toEqual(['alchemy']);
  });

  it('is empty for a thing that is not a crafter', () => {
    expect(craftSkillsOf('Food', [])).toEqual([]);
    expect(craftSkillsOf('', [])).toEqual([]);
  });
});
