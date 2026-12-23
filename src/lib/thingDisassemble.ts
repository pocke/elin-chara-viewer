// How a thing breaks down when the player disassembles it, as the game's
// TaskHarvest decides (GetIdDismantled, ShouldGenerateDismantled and
// HarvestThing) and Trait.CanBeDisassembled. Only what the CSVs say is
// judged; the state of an individual (a placed door, a container with
// contents, an NPC's property) is not.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/TaskHarvest.cs
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/Trait.cs

import { AMMO_TRAITS } from './models/thing';

export interface DisassembleSource {
  id: string;
  // The trait column: the class name without "Trait", then its parameters.
  trait: string;
  quality: number;
  components: string;
  elements: string;
  defMat: string;
  equipment: boolean;
}

export interface DisassembleLookup {
  thingExists: (id: string) => boolean;
  materialCategory: (alias: string) => string | undefined;
}

export type Disassembly =
  | { kind: 'impossible' }
  | { kind: 'cookieOrCake'; chance: number }
  | { kind: 'base' }
  | { kind: 'none' }
  | { kind: 'thing'; id: string; chance: number };

// Trait.CanBeDisassembled is false for a rarity of Artifact (quality 4) and
// above, for TraitTrap and its subclasses, and when CanBeDestroyed is false.
const ARTIFACT_QUALITY = 4;

const TRAP_TRAITS = new Set(['BananaPeel', 'Trap', 'TrapMine', 'TrapSister']);

// The classes whose CanBeDestroyed is false, with their subclasses (the
// override of TraitAbility, TraitBill, TraitBoat, TraitCoreDefense,
// TraitCoreZone, TraitDamnPool, TraitDeed, TraitDeedRelocate, TraitFarmChest,
// TraitGene, TraitNewZone, TraitPunishBall, TraitRecipe, TraitSalesTag,
// TraitStairsLocked, TraitToolBelt, TraitTreeEther and TraitVoidgate).
// TraitPowerStatue is false only for an NPC's property, so it is not here.
const INDESTRUCTIBLE_TRAITS = new Set([
  'Ability',
  'Bill',
  'Boat',
  'CoreDefense',
  'CoreZone',
  'DamnPool',
  'Deed',
  'DeedRelocate',
  'Elevator',
  'FarmChest',
  'Gene',
  'Manhole',
  'MineEntrance',
  'NewZone',
  'PunishBall',
  'Recipe',
  'SalesTag',
  'Stairs',
  'StairsDown',
  'StairsLocked',
  'StairsUp',
  'Teleporter',
  'Tent',
  'ToolBelt',
  'TreeEther',
  'Voidgate',
]);

// The classes that override CanBeDisassembled itself, so that the quality,
// the trap and the CanBeDestroyed checks do not apply: TraitBoard (always
// true), TraitDoor (true unless placed) and TraitShackle (true unless in
// use), with their subclasses. An individual's state is not looked at, so
// the template value is true.
const ALWAYS_DISASSEMBLABLE_TRAITS = new Set([
  'Board',
  'BuildBoard',
  'FactionBoard',
  'HomeBoard',
  'HouseBoard',
  'MapBoard',
  'PartyBoard',
  'QuestBoard',
  'ResearchBoard',
  'ResidentBoard',
  'RoomPlate',
  'Door',
  'DoorAuto',
  'DoorAutoShoji',
  'DoorBig',
  'DoorBigL',
  'DoorBigR',
  'DoorCurtain',
  'DoorCurtain2',
  'DoorCurtain3',
  'DoorFence',
  'DoorSwing',
  'DoorSwingGrass',
  'DoorTrapBig',
  'Cage',
  'CageBreeding',
  'Gallows',
  'Shackle',
  'TortureHorse',
]);

// ShouldGenerateDismantled is false for TraitFakeTile, TraitGrave and
// TraitFoodFishSlice and their subclasses.
const NOTHING_TRAITS = new Set([
  'FakeBlock',
  'FakeObj',
  'FakeTile',
  'Grave',
  'TreeCherry',
  'FoodFishSlice',
]);

// Trait.CraftNum. The subclasses of TraitAmmo and TraitPotion inherit it.
const POTION_TRAITS = new Set([
  'Perfume',
  'Potion',
  'PotionAlchemy',
  'PotionLove',
  'PotionRandom',
]);

// The alias of the element 707 in elements.csv.
const FISH_SLICE_ELEMENT = 'kirimi';
const COOKIE_OR_CAKE_IDS = ['934', '1002'];
const DEFAULT_DIVISOR = 1.1;
const CRAFT_NUM_FACTOR = 1.35;
const ROCK_OR_LOG_DIVISOR = 2.2;
const FISH_SLICE_DIVISOR = 4.4;
const SPECIAL_DESTINATION_CHARS = ['$', '#', '@', '-'];

const traitParts = (trait: string): string[] => trait.split(',');

export const craftNumOf = ({
  id,
  trait,
}: Pick<DisassembleSource, 'id' | 'trait'>): number => {
  const [name, param] = traitParts(trait);
  if (name === 'AmmoRocket') return 20;
  if (AMMO_TRAITS.has(name)) return 40;
  if (name === 'ThrownConsume') return 20;
  if (name === 'FoodFishSlice') return 3;
  if (POTION_TRAITS.has(name) && param === 'HairGrowth') return 3;
  if (name === 'ItemProc' && id === 'bandage') return 3;
  return 1;
};

/** GetIdDismantled */
export const dismantledIdOf = (
  source: DisassembleSource,
  lookup: DisassembleLookup
): string => {
  if (
    source.elements
      .split(',')
      .some((part) => part.split('/')[0] === FISH_SLICE_ELEMENT)
  ) {
    return 'fish_slice';
  }
  const candidates = (source.components.split(',')[0] ?? '')
    .split('|')
    .map((candidate) => candidate.split('/')[0]);
  const category = lookup.materialCategory(source.defMat);
  const isMineral =
    category === 'rock' || category === 'ore' || category === 'gem';
  if (
    candidates.length > 1 &&
    candidates[0] === 'ingot' &&
    candidates[1] === 'log' &&
    !isMineral
  ) {
    return candidates[1];
  }
  return candidates[0];
};

/** One thing gives one dismantled thing with the chance of 1 / the divisor. */
export const disassembleDivisor = (
  source: DisassembleSource,
  destinationId: string
): number => {
  let divisor = DEFAULT_DIVISOR;
  const craftNum = craftNumOf(source);
  if (craftNum > 1) divisor = craftNum * CRAFT_NUM_FACTOR;
  if (destinationId === 'log' || destinationId === 'rock') {
    divisor = ROCK_OR_LOG_DIVISOR;
  } else if (destinationId === 'fish_slice') {
    divisor = FISH_SLICE_DIVISOR;
  }
  if (source.id === 'glass' || source.id === 'brick') {
    divisor = ROCK_OR_LOG_DIVISOR;
  }
  return divisor;
};

export const formatDisassembleChance = (chance: number): string =>
  `${(chance * 100).toFixed(1)}%`;

const canBeDisassembled = (source: DisassembleSource): boolean => {
  const name = traitParts(source.trait)[0];
  if (ALWAYS_DISASSEMBLABLE_TRAITS.has(name)) return true;
  return (
    source.quality < ARTIFACT_QUALITY &&
    !TRAP_TRAITS.has(name) &&
    !INDESTRUCTIBLE_TRAITS.has(name)
  );
};

const generatesDestination = (
  source: DisassembleSource,
  destinationId: string,
  lookup: DisassembleLookup
): boolean =>
  !NOTHING_TRAITS.has(traitParts(source.trait)[0]) &&
  !SPECIAL_DESTINATION_CHARS.some((char) => destinationId.includes(char)) &&
  destinationId !== source.id &&
  lookup.thingExists(destinationId) &&
  source.components !== '';

export const disassemblyOf = (
  source: DisassembleSource,
  lookup: DisassembleLookup
): Disassembly => {
  if (!canBeDisassembled(source)) return { kind: 'impossible' };

  if (COOKIE_OR_CAKE_IDS.includes(source.id)) {
    return {
      kind: 'cookieOrCake',
      chance: 1 / disassembleDivisor(source, ''),
    };
  }

  if (source.equipment) return { kind: 'base' };

  const id = dismantledIdOf(source, lookup);
  if (!generatesDestination(source, id, lookup)) return { kind: 'none' };
  return { kind: 'thing', id, chance: 1 / disassembleDivisor(source, id) };
};
