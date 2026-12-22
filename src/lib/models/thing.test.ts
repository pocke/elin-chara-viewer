import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from '../db';
import { toCsv } from '../testing/csv';
import {
  categoryChain,
  decorateThingName,
  parseCraftBonuses,
  categoryPathLabel,
  categoryPathNames,
  formatDamage,
  formatEnchant,
  formatWeight,
  isCategoryDescendantOf,
  isEquipment,
  isRangedWeapon,
  langGeneralText,
  parseBaseStats,
  penetrationOf,
  parseEnchants,
  thingById,
  thingDetailText,
  thingName,
  ThingRow,
} from './thing';

const VERSION = 'test-thing';
const NO_LANG_VERSION = 'test-thing-nolang';

const THING_COLUMNS = [
  'id',
  'name_JP',
  'name',
  'category',
  'detail_JP',
  'detail',
  'elements',
] as const;
const CATEGORY_COLUMNS = ['id', 'name_JP', 'name', '_parent', 'slot'] as const;
const ELEMENT_COLUMNS = [
  'id',
  'alias',
  'name_JP',
  'name',
  'parentFactor',
  'lvFactor',
  'encFactor',
  'mtp',
  'LV',
  'chance',
  'value',
  'sort',
  'eleP',
  'cooldown',
  'charge',
  'radius',
  'max',
  'partySkill',
] as const;
const LANG_COLUMNS = ['id', 'text_JP', 'text'] as const;

const things = toCsv(THING_COLUMNS, [{ id: 'kunai', category: 'throw' }]);

beforeAll(() => {
  registerVersionData(
    VERSION,
    {
      things,
      categories: toCsv(CATEGORY_COLUMNS, [
        { id: 'resource', name_JP: '資源', name: 'Resource' },
        {
          id: '_resource',
          name_JP: '資源',
          name: 'Resource',
          _parent: 'resource',
          slot: '_void',
        },
        { id: 'weapon' },
        { id: 'melee', _parent: 'weapon', slot: '_void' },
        { id: 'sword', _parent: 'melee', slot: 'hand' },
        { id: 'ranged', _parent: 'weapon', slot: '_void' },
        { id: 'throw', _parent: 'ranged', slot: '' },
        { id: 'loopA', _parent: 'loopB' },
        { id: 'loopB', _parent: 'loopA' },
      ]),
      elements: toCsv(ELEMENT_COLUMNS, [
        { id: '10', alias: 'nutrition', name_JP: '栄養', name: 'Nutrition' },
        { id: '50', alias: 'eleImpact', name_JP: '衝撃', name: 'Impact' },
        { id: '51', alias: 'critical', name_JP: 'クリティカル', name: '' },
      ]),
      langGeneral: toCsv(LANG_COLUMNS, [
        { id: 'both', text_JP: '#1と#2', text: '#1 and #2' },
        { id: 'jpOnly', text_JP: '日本語だけ', text: '' },
        { id: 'dollar', text_JP: '#1', text: '#1' },
      ]),
    },
    {}
  );
  registerVersionData(
    NO_LANG_VERSION,
    { things, categories: toCsv(CATEGORY_COLUMNS, []) },
    {}
  );
});

const row = (fields: Partial<ThingRow>): ThingRow =>
  ({
    __meta: { defaultSortKey: 0 },
    id: 'x',
    name_JP: '',
    name: '',
    category: '',
    trait: '',
    substats: '',
    ...fields,
  }) as ThingRow;

describe('formatWeight', () => {
  it('shows two decimals below 1000', () => {
    expect(formatWeight(500)).toBe('0.50s');
    expect(formatWeight(1)).toBe('0.00s');
  });

  it('shows one decimal from 1000', () => {
    expect(formatWeight(1500)).toBe('1.5s');
    expect(formatWeight(1000)).toBe('1.0s');
  });

  it('shows no decimals for 0', () => {
    expect(formatWeight(0)).toBe('0s');
  });
});

describe('thingName', () => {
  it('returns the name of the language', () => {
    const r = row({ name_JP: 'ナイフ', name: 'knife' });
    expect(thingName(r, 'ja')).toBe('ナイフ');
    expect(thingName(r, 'en')).toBe('knife');
  });

  it('capitalizes the id when the name of the language is empty', () => {
    const r = row({ id: 'spellbook', name_JP: '魔法書', name: '' });
    expect(thingName(r, 'en')).toBe('Spellbook');
    expect(thingName(r, 'ja')).toBe('魔法書');
  });
});

describe('decorateThingName', () => {
  it('leaves a name of quality 0, 1 or -1 as it is', () => {
    for (const quality of [-1, 0, 1]) {
      expect(decorateThingName('cake', quality, true, 'ja')).toBe('cake');
    }
  });

  it('puts ☆ before a legendary or mythical name', () => {
    expect(decorateThingName('ケーキ', 2, false, 'ja')).toBe('☆ケーキ');
    expect(decorateThingName('ケーキ', 3, true, 'ja')).toBe('☆ケーキ');
  });

  it('puts ★ before an artifact name and brackets an equipment', () => {
    expect(decorateThingName('秘密', 4, false, 'ja')).toBe('★秘密');
    expect(decorateThingName('短剣', 4, true, 'ja')).toBe('★《短剣》');
  });

  it('writes the whole English name in title case from quality 2', () => {
    expect(decorateThingName('cake cutter', 2, true, 'en')).toBe(
      '☆Cake Cutter'
    );
    expect(decorateThingName('ether dagger', 4, true, 'en')).toBe(
      '★《Ether Dagger》'
    );
    expect(decorateThingName('cake cutter', 1, true, 'en')).toBe('cake cutter');
    expect(decorateThingName('cake cutter', 0, true, 'en')).toBe('cake cutter');
  });
});

describe('parseCraftBonuses', () => {
  it('reads the craft_bonus tags as element names and values', () => {
    const bonuses = parseCraftBonuses(
      VERSION,
      'noWish,craft_bonus/eleImpact/10,craft_bonus/critical/50',
      'en'
    );
    expect(bonuses.map((b) => formatEnchant(b))).toEqual([
      'Impact +10',
      'critical +50',
    ]);
  });

  it('is empty without the tag', () => {
    expect(parseCraftBonuses(VERSION, 'noWish', 'en')).toEqual([]);
  });
});

describe('thingDetailText', () => {
  it('falls back to the other language', () => {
    const r = row({ detail_JP: '説明', detail: '' });
    expect(thingDetailText(r, 'en')).toBe('説明');
    expect(thingDetailText(r, 'ja')).toBe('説明');
  });
});

describe('thingById', () => {
  it('finds a row by id', () => {
    expect(thingById(VERSION, 'kunai')?.category).toBe('throw');
    expect(thingById(VERSION, 'nothing')).toBeUndefined();
  });
});

describe('categories', () => {
  it('lists the category and its ancestors, nearest first', () => {
    expect(categoryChain(VERSION, 'throw').map((c) => c.id)).toEqual([
      'throw',
      'ranged',
      'weapon',
    ]);
  });

  it('stops on a cycle', () => {
    expect(categoryChain(VERSION, 'loopA').map((c) => c.id)).toEqual([
      'loopA',
      'loopB',
    ]);
  });

  it('treats the category itself as its own descendant', () => {
    expect(isCategoryDescendantOf(VERSION, 'throw', 'throw')).toBe(true);
    expect(isCategoryDescendantOf(VERSION, 'throw', 'ranged')).toBe(true);
    expect(isCategoryDescendantOf(VERSION, 'sword', 'ranged')).toBe(false);
    expect(isCategoryDescendantOf(VERSION, 'unknown', 'ranged')).toBe(false);
  });
});

describe('categoryPathLabel', () => {
  it('joins the names from the top ancestor down with " > "', () => {
    expect(categoryPathLabel(VERSION, '_resource', 'ja')).toBe('資源 > 資源');
    expect(categoryPathLabel(VERSION, '_resource', 'en')).toBe(
      'Resource > Resource'
    );
  });

  it('is only the name for a top category', () => {
    expect(categoryPathLabel(VERSION, 'resource', 'en')).toBe('Resource');
  });

  it('falls back to the id for a category without a name', () => {
    expect(categoryPathLabel(VERSION, 'throw', 'en')).toBe(
      'weapon > ranged > throw'
    );
  });

  it('is the id for an unknown category', () => {
    expect(categoryPathLabel(VERSION, 'unknown', 'en')).toBe('unknown');
  });
});

describe('categoryPathNames', () => {
  it('lists the names of the category and its ancestors in both languages', () => {
    expect(categoryPathNames(VERSION, '_resource').sort()).toEqual(
      ['Resource', 'Resource', '資源', '資源'].sort()
    );
  });
});

describe('isEquipment', () => {
  it('is true for a category with a slot', () => {
    expect(isEquipment(VERSION, row({ category: 'sword' }))).toBe(true);
  });

  it('is true for a ranged weapon or ammo trait without a slot', () => {
    expect(
      isEquipment(VERSION, row({ category: 'throw', trait: 'ToolRangeBow' }))
    ).toBe(true);
    expect(
      isEquipment(VERSION, row({ category: 'throw', trait: 'ToolRangeCane,1' }))
    ).toBe(true);
    expect(
      isEquipment(VERSION, row({ category: 'throw', trait: 'AmmoArrow' }))
    ).toBe(true);
  });

  it('is false for a thrown item in a ranged category', () => {
    expect(
      isEquipment(VERSION, row({ category: 'throw', trait: 'ThrownConsume' }))
    ).toBe(false);
    expect(isEquipment(VERSION, row({ category: 'throw' }))).toBe(false);
  });

  it('does not inherit the slot from the parent', () => {
    expect(isEquipment(VERSION, row({ category: 'melee' }))).toBe(false);
  });

  it('is false for _void slots and unknown categories', () => {
    expect(isEquipment(VERSION, row({ category: '_resource' }))).toBe(false);
    expect(isEquipment(VERSION, row({ category: 'unknown' }))).toBe(false);
  });
});

describe('isRangedWeapon', () => {
  it('takes the first element of the trait', () => {
    expect(isRangedWeapon(row({ trait: 'ToolRangeGun' }))).toBe(true);
    expect(isRangedWeapon(row({ trait: 'AmmoArrow' }))).toBe(false);
    expect(isRangedWeapon(row({ trait: 'Thrown,ToolRange' }))).toBe(false);
    expect(isRangedWeapon(row({ trait: '' }))).toBe(false);
  });
});

describe('parseBaseStats', () => {
  it('reads dice, hit and damage from offense and dv and pv from defense', () => {
    expect(parseBaseStats('2,8,5,4', '3,2')).toEqual({
      diceCount: 2,
      diceSides: 8,
      hit: 5,
      dmg: 4,
      dv: 3,
      pv: 2,
    });
  });

  it('treats missing values as 0', () => {
    expect(parseBaseStats('1,1', '')).toEqual({
      diceCount: 1,
      diceSides: 1,
      hit: 0,
      dmg: 0,
      dv: 0,
      pv: 0,
    });
  });
});

describe('penetrationOf', () => {
  it('reads the first element of substats', () => {
    expect(penetrationOf(row({ substats: '20,5' }))).toBe(20);
    expect(penetrationOf(row({ substats: '-10' }))).toBe(-10);
  });

  it('is 0 without substats', () => {
    expect(penetrationOf(row({ substats: '' }))).toBe(0);
    expect(penetrationOf(row({ substats: 'x' }))).toBe(0);
  });
});

describe('formatDamage', () => {
  it('writes dice and the flat damage', () => {
    expect(formatDamage({ diceCount: 2, diceSides: 8, dmg: 4 })).toBe('2d8+4');
    expect(formatDamage({ diceCount: 2, diceSides: 8, dmg: -1 })).toBe('2d8-1');
    expect(formatDamage({ diceCount: 2, diceSides: 8, dmg: 0 })).toBe('2d8');
  });

  it('writes only the flat damage without dice', () => {
    expect(formatDamage({ diceCount: 0, diceSides: 0, dmg: 3 })).toBe('3');
  });
});

describe('langGeneralText', () => {
  it('replaces #1 and #2', () => {
    expect(langGeneralText(VERSION, 'both', 'en', 'a', 'b')).toBe('a and b');
    expect(langGeneralText(VERSION, 'both', 'ja', 'a', 'b')).toBe('aとb');
  });

  it('falls back to Japanese when the English text is empty', () => {
    expect(langGeneralText(VERSION, 'jpOnly', 'en')).toBe('日本語だけ');
  });

  it('does not interpret $ patterns in the arguments', () => {
    expect(langGeneralText(VERSION, 'dollar', 'en', "$&$'")).toBe("$&$'");
  });

  it('returns an empty string for a missing key or table', () => {
    expect(langGeneralText(VERSION, 'nothing', 'en')).toBe('');
    expect(langGeneralText(NO_LANG_VERSION, 'both', 'en')).toBe('');
  });
});

describe('parseEnchants', () => {
  it('reads element names and values', () => {
    const enchants = parseEnchants(VERSION, 'eleImpact/25,critical/30', 'en');
    expect(enchants.map((e) => formatEnchant(e))).toEqual([
      'Impact +25',
      'critical +30',
    ]);
  });

  it('uses the Japanese name for ja, and omits the value when absent', () => {
    const enchants = parseEnchants(VERSION, 'eleImpact,resMissing/-3', 'ja');
    expect(enchants.map((e) => formatEnchant(e))).toEqual([
      '衝撃',
      'resMissing -3',
    ]);
  });

  it('returns nothing for an empty string', () => {
    expect(parseEnchants(VERSION, '', 'en')).toEqual([]);
  });
});
