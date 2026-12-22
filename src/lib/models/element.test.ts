import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from '../db';
import { toCsv } from '../testing/csv';
import {
  attackElementsWithResistance,
  elementByAlias,
  elementByAliasIgnoreCase,
  resistanceElements,
} from './element';

const VERSION = 'test-element';
const VERSION_WITHOUT_CAT = 'test-element-without-cat';
const VERSION_WITHOUT_FIRE = 'test-element-without-fire';

const COLUMNS = [
  'id',
  'alias',
  'name_JP',
  'name',
  'aliasParent',
  'aliasRef',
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
  'altname_JP',
  'altname',
] as const;

type ElementCsvRow = Partial<Record<(typeof COLUMNS)[number], string>>;

const csv = (rows: ElementCsvRow[]): string => toCsv(COLUMNS, rows);

const RESISTANCE_NAMES = [
  'Fire',
  'Cold',
  'Lightning',
  'Darkness',
  'Mind',
  'Poison',
  'Nether',
  'Sound',
  'Nerve',
  'Chaos',
  'Holy',
  'Magic',
  'Ether',
  'Acid',
  'Cut',
  'Impact',
];

const ALTNAMES: Record<string, { ja: string; en: string }> = {
  Fire: { ja: '炎,レッド,燃える,ファイア', en: 'fire,red,burning,fire' },
  Nether: { ja: '死,ヘル,地獄の,ヘル', en: 'death,nether,hell,nether' },
  Mind: { ja: '心', en: 'mind' },
};

const elementPair = (
  name: string,
  eleId: number,
  resId: number,
  chance: string
): ElementCsvRow[] => [
  {
    id: String(eleId),
    alias: `ele${name}`,
    name_JP: name,
    name,
    aliasRef: `res${name}`,
    chance,
    altname_JP: ALTNAMES[name]?.ja,
    altname: ALTNAMES[name]?.en,
  },
  {
    id: String(resId),
    alias: `res${name}`,
    name_JP: name,
    name,
    aliasParent: `ele${name}`,
  },
];

const elementRows = (names: string[], withCat: boolean): ElementCsvRow[] => [
  ...names.flatMap((name, i) => elementPair(name, 910 + i, 950 + i, '100')),
  {
    id: '926',
    alias: 'eleVoid',
    name_JP: '無',
    name: 'Void',
    aliasRef: 'resDamage',
    chance: '0',
  },
  {
    id: '971',
    alias: 'resDamage',
    name_JP: 'ダメージ耐性',
    name: 'Damage',
    aliasParent: 'eleVoid',
  },
  ...(withCat ? elementPair('Cat', 927, 973, '0') : []),
];

beforeAll(() => {
  registerVersionData(
    VERSION,
    {
      elements: csv([
        ...elementRows(RESISTANCE_NAMES, true),
        { id: '7001', alias: 'ball_', name_JP: '渦', name: 'Ball' },
        { id: '7010', alias: 'flare_', name_JP: 'フレア', name: 'Flare' },
        { id: '7011', alias: 'comet_', name_JP: 'コメット', name: 'Comet' },
        { id: '7012', alias: 'missile_', name_JP: 'ミサイル', name: 'Missile' },
        { id: '7006', alias: 'miasma_', name_JP: '瘴気', name: 'Miasma' },
        { id: '7099', alias: 'unknown_', name_JP: '未知', name: 'Unknown' },
        // Differs from eleSound only in letter case.
        { id: '990', alias: 'elesound', name_JP: '音2', name: 'Sound2' },
      ]),
    },
    {}
  );
  registerVersionData(
    VERSION_WITHOUT_CAT,
    { elements: csv(elementRows(RESISTANCE_NAMES, false)) },
    {}
  );
  registerVersionData(
    VERSION_WITHOUT_FIRE,
    {
      elements: csv(
        elementRows(
          RESISTANCE_NAMES.filter((name) => name !== 'Fire'),
          true
        )
      ),
    },
    {}
  );
});

describe('resistanceElements', () => {
  it('includes the cat resistance', () => {
    const aliases = resistanceElements(VERSION).map((e) => e.alias);

    expect(aliases).toContain('resCat');
  });

  it('omits the cat resistance from a version that predates it', () => {
    const aliases = resistanceElements(VERSION_WITHOUT_CAT).map((e) => e.alias);

    expect(aliases).toHaveLength(RESISTANCE_NAMES.length);
    expect(aliases).not.toContain('resCat');
  });

  it('throws when a resistance other than the cat one is missing', () => {
    expect(() => resistanceElements(VERSION_WITHOUT_FIRE)).toThrow(
      'Element not found: resFire'
    );
  });
});

describe('attackElementsWithResistance', () => {
  it('returns the attack element of each resistance, including cat with chance 0', () => {
    const aliases = attackElementsWithResistance(VERSION).map((e) => e.alias);
    const expected = resistanceElements(VERSION).map((e) =>
      e.alias.replace(/^res/, 'ele')
    );

    expect(aliases).toEqual(expected);
    expect(aliases).toContain('eleCat');
  });

  it('excludes the void element, which has no resistance of its own', () => {
    const aliases = attackElementsWithResistance(VERSION).map((e) => e.alias);

    expect(aliases).not.toContain('eleVoid');
  });

  it('omits the cat element from a version that predates it', () => {
    const aliases = attackElementsWithResistance(VERSION_WITHOUT_CAT).map(
      (e) => e.alias
    );

    expect(aliases).toHaveLength(RESISTANCE_NAMES.length);
    expect(aliases).not.toContain('eleCat');
  });
});

describe('elementByAliasIgnoreCase', () => {
  it('finds an element whose alias differs only in letter case', () => {
    expect(elementByAliasIgnoreCase(VERSION, 'elepoison')?.alias).toBe(
      'elePoison'
    );
  });

  it('returns undefined when no alias matches', () => {
    expect(elementByAliasIgnoreCase(VERSION, 'eleFoo')).toBeUndefined();
  });

  it('prefers the exact match when aliases collide in lower case', () => {
    expect(elementByAliasIgnoreCase(VERSION, 'elesound')?.id).toBe('990');
    expect(elementByAliasIgnoreCase(VERSION, 'eleSound')?.alias).toBe(
      'eleSound'
    );
  });

  it('picks the last alias when none matches exactly, like the game', () => {
    expect(elementByAliasIgnoreCase(VERSION, 'ELESOUND')?.alias).toBe(
      'elesound'
    );
  });
});

describe('Element#abilityName', () => {
  const mold = (alias: string) => elementByAlias(VERSION, alias)!;
  const fire = () => elementByAlias(VERSION, 'eleFire')!;
  const nether = () => elementByAlias(VERSION, 'eleNether')!;

  it('fills the mold template with the first altname', () => {
    expect(mold('ball_').abilityName(fire(), 'ja')).toBe('炎の球');
    expect(mold('ball_').abilityName(fire(), 'en')).toBe('fire ball');
  });

  it('uses the English template that puts the element after the noun', () => {
    expect(mold('miasma_').abilityName(nether(), 'ja')).toBe('死の瘴気');
    expect(mold('miasma_').abilityName(nether(), 'en')).toBe('miasma of death');
  });

  it.each([
    ['flare_', 'ヘル・フレア', 'nether flare'],
    ['comet_', 'ヘル・コメット', 'nether comet'],
    ['missile_', 'ヘル・ミサイル', 'nether missile'],
  ])('uses the fourth altname for %s', (alias, ja, en) => {
    expect(mold(alias).abilityName(nether(), 'ja')).toBe(ja);
    expect(mold(alias).abilityName(nether(), 'en')).toBe(en);
  });

  it('uses the last altname when there are fewer than four, like the game', () => {
    const mind = elementByAlias(VERSION, 'eleMind')!;

    expect(mold('flare_').abilityName(mind, 'en')).toBe('mind flare');
  });

  it('falls back to the element name when the altname is missing', () => {
    const cold = elementByAlias(VERSION, 'eleCold')!;

    expect(mold('ball_').abilityName(cold, 'en')).toBe('Cold ball');
  });

  it('keeps the previous format for a mold without a template', () => {
    expect(mold('unknown_').abilityName(fire(), 'en')).toBe('fire Unknown');
    expect(mold('unknown_').abilityName(fire(), 'ja')).toBe('炎の未知');
  });

  it('returns the mold name when there is no element', () => {
    expect(mold('ball_').abilityName(null, 'ja')).toBe('渦');
    expect(mold('ball_').abilityName(null, 'en')).toBe('Ball');
  });
});
