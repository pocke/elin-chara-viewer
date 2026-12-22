import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from './db';
import { toCsv } from './testing/csv';
import { thingDetail, thingListData, ThingListData } from './thingPage';

const VERSION = 'test-thing-page';

const THING_COLUMNS = [
  'id',
  'name_JP',
  'name',
  'category',
  'value',
  'LV',
  'chance',
  'quality',
  'weight',
  'electricity',
  'trait',
  'elements',
  'offense',
  'defense',
  'tag',
  'defMat',
  'detail_JP',
  'detail',
] as const;
const CATEGORY_COLUMNS = ['id', 'name_JP', 'name', '_parent', 'slot', 'skill'];
const MATERIAL_COLUMNS = ['id', 'alias', 'name_JP', 'name', 'hardness'];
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
const LANG_COLUMNS = ['id', 'text_JP', 'text'];

const element = (id: string, alias: string, name_JP: string, name: string) => ({
  id,
  alias,
  name_JP,
  name,
});

beforeAll(() => {
  registerVersionData(
    VERSION,
    {
      things: toCsv(THING_COLUMNS, [
        {
          id: 'kunai',
          name_JP: '投げナイフ',
          name: 'throwing dagger',
          category: 'throw',
          value: '10',
          LV: '11',
          chance: '1000',
          weight: '1500',
          trait: 'ThrownConsume',
          elements: 'eleImpact/25,critical/30',
          offense: '1,6,2,3',
          tag: 'throwWeapon',
          defMat: 'iron',
          detail_JP: '異国の投擲武器だ。',
          detail: 'A foreign throwing weapon.',
        },
        {
          id: 'sword_x',
          name_JP: '名剣',
          name: 'fine sword',
          category: 'sword',
          quality: '4',
          offense: '2,8,5,4',
          defense: '1,2',
        },
        {
          id: 'plain_sword',
          name_JP: '剣',
          name: 'sword',
          category: 'sword',
          offense: '2,8,5,4',
        },
        {
          id: 'ore',
          name_JP: '鉱石',
          name: 'ore',
          category: '_resource',
          weight: '500',
          electricity: '-3',
          trait: 'ToolHammer',
          elements: 'nutrition/20',
          tag: 'rareResource,tourism',
          defMat: 'iron',
        },
        {
          id: 'generator',
          name_JP: '発電機',
          name: 'generator',
          category: 'resource',
          electricity: '4',
        },
        { id: 'spellbook', name_JP: '魔法書', category: 'resource' },
      ]),
      categories: toCsv(CATEGORY_COLUMNS, [
        { id: 'resource', name_JP: '資源', name: 'Resource' },
        {
          id: '_resource',
          name_JP: '素材',
          name: 'Material',
          _parent: 'resource',
          slot: '_void',
          skill: '_void',
        },
        { id: 'weapon', name_JP: '武器', name: 'Weapon' },
        { id: 'melee', name_JP: '近接', name: 'Melee', _parent: 'weapon' },
        {
          id: 'sword',
          name_JP: '剣',
          name: 'Sword',
          _parent: 'melee',
          slot: 'hand',
          skill: 'weaponSword',
        },
        { id: 'ranged', name_JP: '遠隔', name: 'Ranged', _parent: 'weapon' },
        {
          id: 'throw',
          name_JP: '投擲',
          name: 'Throwing',
          _parent: 'ranged',
          skill: 'throwing',
        },
        { id: 'unused', name_JP: '未使用', name: 'Unused' },
      ]),
      materials: toCsv(MATERIAL_COLUMNS, [
        { id: '2', alias: 'iron', name_JP: '鉄', name: 'iron', hardness: '56' },
      ]),
      elements: toCsv(ELEMENT_COLUMNS, [
        element('10', 'nutrition', '栄養', 'Nutrition'),
        element('50', 'eleImpact', '衝撃', 'Impact'),
        element('51', 'critical', 'クリティカル', 'Critical'),
        element('132', 'tactics', '戦術', 'Tactics'),
        element('133', 'marksman', '射撃', 'Marksman'),
        element('200', 'hand', '手', 'Hand'),
        element('201', 'weaponSword', '剣術', 'Sword'),
        element('202', 'throwing', '投擲', 'Throwing'),
      ]),
      langGeneral: toCsv(LANG_COLUMNS, [
        {
          id: 'isCategorized',
          text_JP: 'それは#1に分類される。',
          text: 'It is categorized as #1.',
        },
        {
          id: 'isMadeOf',
          text_JP: 'それは#1でできている。',
          text: 'It is made of #1.',
        },
        {
          id: 'isUseSkill',
          text_JP: 'それは#1と#2の技能を使用する。',
          text: 'It uses #1 and #2 skills.',
        },
        {
          id: 'isEquipable',
          text_JP: 'それは#1に装備できる。',
          text: 'It can be equipped to #1.',
        },
        {
          id: 'isGenerateElectricity',
          text_JP: '発電#1',
          text: 'generates #1',
        },
        { id: 'isConsumeElectricity', text_JP: '消費#1', text: 'consumes #1' },
        {
          id: 'isThrowWeapon',
          text_JP: '投擲に適している。',
          text: 'Suitable for throwing.',
        },
        { id: 'isRareResource', text_JP: '稀少。', text: 'Rare.' },
        { id: 'isTourism', text_JP: '観光。', text: 'Tourism.' },
        { id: '_nutrition', text_JP: '栄養: #1', text: 'Nutrition #1' },
        { id: '_hardness', text_JP: '硬度: #1', text: 'Hardness #1' },
        { id: 'DMG', text_JP: 'ダメージ', text: 'Dmg' },
        { id: 'HIT', text_JP: '命中', text: 'Hit' },
        { id: 'DV', text_JP: 'DV', text: 'DV' },
        { id: 'PV', text_JP: 'PV', text: 'PV' },
        { id: 'hint_TraitToolHammer', text_JP: '解体できる。', text: '' },
      ]),
    },
    {}
  );
});

describe('thingListData', () => {
  let data: ThingListData;
  beforeAll(() => {
    data = thingListData(VERSION, 'en');
  });
  const byId = (id: string) => data.rows.find((row) => row.id === id)!;

  it('builds a row of the page language', () => {
    expect(byId('kunai')).toMatchObject({
      name: 'throwing dagger',
      categoryId: 'throw',
      categoryPath: ['throw', 'ranged', 'weapon'],
      weight: 1500,
      materialName: 'iron',
      value: 10,
      level: 11,
      chance: 1000,
      enchants: 'Impact +25, Critical +30',
    });
  });

  it('uses the Japanese strings for ja', () => {
    const row = thingListData(VERSION, 'ja').rows.find(
      (r) => r.id === 'kunai'
    )!;
    expect(row.name).toBe('投げナイフ');
    expect(row.materialName).toBe('鉄');
  });

  it('searches by both names', () => {
    expect(byId('spellbook').search).toContain('魔法書');
    expect(byId('spellbook').search).toContain('spellbook');
  });

  it('has stats for equipment only', () => {
    expect(byId('kunai').stats).toEqual({
      dmg: '1d6+3',
      dmgAverage: 6.5,
      hit: 2,
      dv: 0,
      pv: 0,
    });
    expect(byId('plain_sword').stats).not.toBeNull();
    expect(byId('ore').stats).toBeNull();
  });

  it('lists the used categories and their ancestors only', () => {
    expect(data.categories.find((c) => c.id === 'throw')?.name).toBe(
      'Throwing'
    );
    expect(data.categories.map((category) => category.id)).toEqual([
      'resource',
      '_resource',
      'weapon',
      'melee',
      'sword',
      'ranged',
      'throw',
    ]);
  });
});

describe('thingDetail', () => {
  it('returns undefined for an unknown id', () => {
    expect(thingDetail(VERSION, 'nothing', 'en')).toBeUndefined();
  });

  it('describes an equipment in the order of the game note', () => {
    const detail = thingDetail(VERSION, 'kunai', 'en')!;
    expect(detail.name).toBe('throwing dagger');
    expect(detail.weightText).toBe('1.5s');
    expect(detail.equipmentStats).toEqual([
      { label: 'Dmg', value: '1d6+3' },
      { label: 'Hit', value: '2' },
      { label: 'DV', value: '0' },
      { label: 'PV', value: '0' },
    ]);
    expect(detail.baseValuesOnly).toBe(true);
    expect(detail.statLines).toEqual([]);
    expect(detail.flavor).toBe('A foreign throwing weapon.');
    expect(detail.lines).toEqual([
      'It is made of iron.',
      'It is categorized as Throwing.',
      'It uses Throwing and Marksman skills.',
      'Suitable for throwing.',
    ]);
    expect(detail.enchants).toEqual(['Impact +25', 'Critical +30']);
  });

  it('uses the melee skill pair and the slot for a melee weapon', () => {
    const detail = thingDetail(VERSION, 'plain_sword', 'en')!;
    expect(detail.lines).toEqual([
      'It is categorized as Sword.',
      'It uses Sword and Tactics skills.',
      'It can be equipped to Hand.',
    ]);
  });

  it('shows the unique equipment values as they are', () => {
    expect(thingDetail(VERSION, 'sword_x', 'en')!.baseValuesOnly).toBe(false);
  });

  it('shows nutrition and hardness for a non-equipment', () => {
    const detail = thingDetail(VERSION, 'ore', 'en')!;
    expect(detail.equipmentStats).toBeNull();
    expect(detail.statLines).toEqual(['Nutrition 20', 'Hardness 56']);
    expect(detail.enchants).toEqual([]);
    expect(detail.lines).toEqual([
      'It is made of iron.',
      'It is categorized as Material.',
      'consumes 3',
      'Rare.',
      'Tourism.',
      '解体できる。',
    ]);
  });

  it('shows generated electricity', () => {
    expect(thingDetail(VERSION, 'generator', 'ja')!.lines).toContain('発電4');
  });

  it('names an item without an English name after its id', () => {
    expect(thingDetail(VERSION, 'spellbook', 'en')!.name).toBe('Spellbook');
  });

  it('returns the raw columns', () => {
    expect(thingDetail(VERSION, 'kunai', 'en')!.raw).toEqual({
      id: 'kunai',
      level: 11,
      value: 10,
      chance: 1000,
      quality: 0,
      tag: 'throwWeapon',
      trait: 'ThrownConsume',
      components: '',
      factory: '',
    });
  });
});
