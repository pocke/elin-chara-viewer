import { describe, expect, it } from 'vitest';
import {
  disassembleDivisor,
  disassemblyOf,
  DisassembleLookup,
  DisassembleSource,
  dismantledIdOf,
  formatDisassembleChance,
} from './thingDisassemble';

const things = new Set([
  'log',
  'rock',
  'ingot',
  'ore',
  'fish_slice',
  'plank',
  'cutstone',
  'bark',
  'clay',
  'fragment',
]);
const lookup: DisassembleLookup = {
  thingExists: (id) => things.has(id),
  materialCategory: (alias) =>
    ({ iron: 'ore', granite: 'rock', oak: 'wood' })[alias],
};

const source = (patch: Partial<DisassembleSource>): DisassembleSource => ({
  id: 'item',
  trait: '',
  quality: 0,
  components: 'log',
  elements: '',
  defMat: 'oak',
  equipment: false,
  ...patch,
});

describe('dismantledIdOf', () => {
  it('takes the first component and drops the count', () => {
    expect(
      dismantledIdOf(source({ components: 'rock/3,nail/2' }), lookup)
    ).toBe('rock');
  });

  it('takes the first candidate of a | list', () => {
    expect(
      dismantledIdOf(
        source({ components: 'bark/2|fiber|texture,resin/1' }),
        lookup
      )
    ).toBe('bark');
  });

  it('turns ingot|log into log unless the material is rock, ore or gem', () => {
    const c = 'ingot|log';
    expect(
      dismantledIdOf(source({ components: c, defMat: 'oak' }), lookup)
    ).toBe('log');
    expect(
      dismantledIdOf(source({ components: c, defMat: 'iron' }), lookup)
    ).toBe('ingot');
    expect(
      dismantledIdOf(source({ components: c, defMat: 'granite' }), lookup)
    ).toBe('ingot');
  });

  it('keeps ingot|log as ingot when the first is not ingot', () => {
    expect(
      dismantledIdOf(source({ components: 'plank|log', defMat: 'oak' }), lookup)
    ).toBe('plank');
  });

  it('is fish_slice for a thing with the element 707', () => {
    expect(
      dismantledIdOf(source({ elements: 'eleFire/1,kirimi/1' }), lookup)
    ).toBe('fish_slice');
    expect(dismantledIdOf(source({ elements: 'kirimi2/1' }), lookup)).toBe(
      'log'
    );
  });
});

describe('disassembleDivisor', () => {
  const divisor = (patch: Partial<DisassembleSource>, dest = 'plank') =>
    disassembleDivisor(source(patch), dest);

  it('is 1.1 by default', () => {
    expect(divisor({})).toBeCloseTo(1.1);
  });

  it('is the CraftNum times 1.35 for a trait with a CraftNum above 1', () => {
    expect(divisor({ trait: 'ThrownConsume' })).toBeCloseTo(27);
    expect(divisor({ trait: 'Ammo' })).toBeCloseTo(54);
    expect(divisor({ trait: 'AmmoArrow' })).toBeCloseTo(54);
    expect(divisor({ trait: 'AmmoRocket' })).toBeCloseTo(27);
    expect(divisor({ trait: 'FoodFishSlice' })).toBeCloseTo(4.05);
  });

  it('has a CraftNum of 3 for a HairGrowth potion and a bandage only', () => {
    expect(divisor({ trait: 'Potion,HairGrowth,100' })).toBeCloseTo(4.05);
    expect(divisor({ trait: 'PotionLove,HairGrowth' })).toBeCloseTo(4.05);
    expect(divisor({ trait: 'Potion,Heal,100' })).toBeCloseTo(1.1);
    expect(
      divisor({ id: 'bandage', trait: 'ItemProc,Buff,ConBandage' })
    ).toBeCloseTo(4.05);
    expect(divisor({ id: 'other', trait: 'ItemProc,Buff' })).toBeCloseTo(1.1);
  });

  it('is 2.2 for a log or a rock and 4.4 for a fish_slice, over the CraftNum', () => {
    expect(divisor({}, 'log')).toBeCloseTo(2.2);
    expect(divisor({}, 'rock')).toBeCloseTo(2.2);
    expect(divisor({}, 'fish_slice')).toBeCloseTo(4.4);
    expect(divisor({ trait: 'Ammo' }, 'log')).toBeCloseTo(2.2);
  });

  it('is 2.2 for glass and brick over everything else', () => {
    expect(divisor({ id: 'glass' }, 'fragment')).toBeCloseTo(2.2);
    expect(divisor({ id: 'brick' }, 'clay')).toBeCloseTo(2.2);
    expect(divisor({ id: 'brick' }, 'fish_slice')).toBeCloseTo(2.2);
  });
});

describe('formatDisassembleChance', () => {
  it('writes the percent with one decimal', () => {
    expect(formatDisassembleChance(1 / 1.1)).toBe('90.9%');
    expect(formatDisassembleChance(1 / 2.2)).toBe('45.5%');
    expect(formatDisassembleChance(1 / 54)).toBe('1.9%');
  });
});

describe('disassemblyOf', () => {
  const of = (patch: Partial<DisassembleSource>) =>
    disassemblyOf(source(patch), lookup);

  it('gives a thing to link with the chance', () => {
    expect(of({ components: 'plank/1' })).toEqual({
      kind: 'thing',
      id: 'plank',
      chance: 1 / 1.1,
    });
  });

  it('uses the divisor of the thing that comes out', () => {
    expect(of({ components: 'log' })).toMatchObject({
      kind: 'thing',
      id: 'log',
      chance: 1 / 2.2,
    });
  });

  it('is base for an equipment, whatever its components are', () => {
    expect(
      of({ equipment: true, components: 'weapon_broken,ingot/2,+rune' })
    ).toEqual({
      kind: 'base',
    });
    expect(
      of({ equipment: true, trait: 'AmmoArrow', components: 'log' })
    ).toEqual({
      kind: 'base',
    });
  });

  it('gives fish_slice for the fish slice element, whatever the components say', () => {
    expect(of({ elements: 'kirimi/1', components: 'log' })).toMatchObject({
      kind: 'thing',
      id: 'fish_slice',
      chance: 1 / 4.4,
    });
  });

  describe('impossible', () => {
    it('is for a quality of 4 or more', () => {
      expect(of({ quality: 4 })).toEqual({ kind: 'impossible' });
      expect(of({ quality: 3 })).not.toEqual({ kind: 'impossible' });
    });

    it('is for a trap and for a trait that cannot be destroyed', () => {
      expect(of({ trait: 'Trap' })).toEqual({ kind: 'impossible' });
      expect(of({ trait: 'BananaPeel' })).toEqual({ kind: 'impossible' });
      expect(of({ trait: 'Stairs,1' })).toEqual({ kind: 'impossible' });
      expect(of({ trait: 'Manhole' })).toEqual({ kind: 'impossible' });
      expect(of({ trait: 'Recipe' })).toEqual({ kind: 'impossible' });
    });

    it('does not apply to a board, a door or a shackle', () => {
      expect(of({ trait: 'QuestBoard', components: 'plank/1' })).toMatchObject({
        kind: 'thing',
        id: 'plank',
      });
      expect(
        of({ trait: 'Board', quality: 4, components: 'plank' })
      ).toMatchObject({ kind: 'thing' });
      expect(of({ trait: 'DoorBig', components: 'plank' })).toMatchObject({
        kind: 'thing',
      });
      expect(of({ trait: 'Gallows', components: 'plank' })).toMatchObject({
        kind: 'thing',
      });
    });

    it('comes before everything else', () => {
      expect(of({ quality: 4, equipment: true })).toEqual({
        kind: 'impossible',
      });
      expect(of({ quality: 4, id: '934' })).toEqual({ kind: 'impossible' });
      expect(of({ quality: 4, components: '-' })).toEqual({
        kind: 'impossible',
      });
    });
  });

  describe('none', () => {
    it('is for the traits that never leave anything', () => {
      expect(of({ trait: 'FakeTile' })).toEqual({ kind: 'none' });
      expect(of({ trait: 'FakeObj' })).toEqual({ kind: 'none' });
      expect(of({ trait: 'Grave' })).toEqual({ kind: 'none' });
      expect(of({ trait: 'TreeCherry' })).toEqual({ kind: 'none' });
      expect(of({ trait: 'FoodFishSlice' })).toEqual({ kind: 'none' });
    });

    it('is for a destination the game does not generate', () => {
      expect(of({ components: '-' })).toEqual({ kind: 'none' });
      expect(of({ components: '#torso' })).toEqual({ kind: 'none' });
      expect(of({ components: 'chunk@snow' })).toEqual({ kind: 'none' });
      expect(of({ components: '$dye' })).toEqual({ kind: 'none' });
      expect(of({ components: 'unknown_thing' })).toEqual({ kind: 'none' });
    });

    it('is for a destination that is the thing itself', () => {
      expect(of({ id: 'log', components: 'log' })).toEqual({ kind: 'none' });
    });

    it('is for empty components', () => {
      expect(of({ components: '' })).toEqual({ kind: 'none' });
    });
  });

  describe('cookie or cake', () => {
    it('is for 934 and 1002, with the default chance', () => {
      expect(of({ id: '934', trait: 'SpecialLantern,4' })).toEqual({
        kind: 'cookieOrCake',
        chance: 1 / 1.1,
      });
      expect(of({ id: '1002', components: 'dye' })).toMatchObject({
        kind: 'cookieOrCake',
      });
    });

    it('comes before the equipment rule', () => {
      expect(of({ id: '934', equipment: true })).toMatchObject({
        kind: 'cookieOrCake',
      });
    });
  });
});
