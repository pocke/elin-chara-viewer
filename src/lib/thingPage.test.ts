import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from './db';
import { toCsv } from './testing/csv';
import { thingById } from './models/thing';
import {
  enchantValuesOf,
  thingCategoryPageData,
  thingCategoryPageIds,
  thingDetail,
  thingExtraOf,
  thingListData,
  ThingListData,
  thingMetaDescription,
  thingPageIds,
  thingPageUrl,
} from './thingPage';

const VERSION = 'test-thing-page';
const TILE_VERSION = 'test-thing-page-tiles';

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
  'substats',
  'tag',
  'defMat',
  'detail_JP',
  'detail',
  'unusedColumn',
  '***',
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
          detail: 'A lump of ore ',
          detail_JP: '鉱石の塊、',
        },
        {
          id: 'generator',
          name_JP: '発電機',
          name: 'generator',
          category: 'resource',
          electricity: '4',
        },
        {
          id: 'spellbook',
          name_JP: '魔法書',
          category: 'resource',
          detail: 'Made by Cyber Dome Inc,',
        },
        { id: 'no_category', name_JP: '無分類' },
        {
          id: 'no_wish_tag',
          name_JP: '禁',
          name: 'nowish',
          category: 'resource',
          tag: 'noWish,noShop',
        },
        {
          id: 'god_q4',
          name_JP: '神器',
          name: 'god item',
          category: 'resource',
          quality: '4',
          tag: 'godArtifact',
        },
        ...['medal', 'plat', 'money', 'money2'].map((id) => ({
          id,
          name_JP: id,
          name: id,
          category: 'resource',
          quality: '4',
        })),
        {
          id: 'chipped',
          name_JP: '禁',
          name: 'forbidden',
          category: 'resource',
          tag: 'noWish,noShop,godArtifact',
        },
        {
          id: 'exotic_x',
          name_JP: '異国',
          name: 'exotic',
          category: 'resource',
          tag: 'exotic',
          chance: '1000',
        },
        {
          id: 'exotic_zero',
          name_JP: '異国0',
          name: 'exotic zero',
          category: 'resource',
          tag: 'exotic',
          chance: '0',
        },
        {
          id: 'drug_x',
          name_JP: '薬',
          name: 'drug',
          category: 'resource',
          tag: 'drug',
          chance: '2000',
        },
        {
          id: 'drug_zero',
          name_JP: '薬0',
          name: 'drug zero',
          category: 'resource',
          tag: 'drug',
          chance: '0',
        },
        {
          id: 'drug_noshop',
          name_JP: '非売薬',
          name: 'unsold drug',
          category: 'resource',
          tag: 'drug,noShop',
        },
        {
          id: 'bonus_x',
          name_JP: '加護',
          name: 'bonus',
          category: 'resource',
          tag: 'craft_bonus/eleImpact/10,craft_bonus/critical/50',
        },
        {
          id: 'bow_x',
          name_JP: '弓',
          name: 'bow',
          category: 'bow',
          trait: 'ToolRangeBow',
          offense: '1,10,3,0',
          substats: '20,5',
        },
        {
          id: 'cane_x',
          name_JP: '杖',
          name: 'cane',
          category: 'cane',
          trait: 'ToolRangeCane',
        },
        {
          id: 'melee_gun',
          name_JP: '剣銃',
          name: 'gunblade',
          category: 'sword',
          trait: 'ToolRangeGun',
        },
        {
          id: 'force_sword',
          name_JP: '理力剣',
          name: 'force sword',
          category: 'sword',
          elements: 'force_weapon/5',
        },
        {
          id: 'pen_ring',
          name_JP: '貫通輪',
          name: 'penetrating ring',
          category: 'sword',
          offense: '0,0,0,0',
          substats: '50',
        },
        {
          id: 'dull_blade',
          name_JP: 'なまくら',
          name: 'dull blade',
          category: 'sword',
          substats: '-10',
        },
        {
          id: 'lightsaber',
          name_JP: '光剣',
          name: 'lightsaber',
          category: 'sword',
          elements: 'force_weapon',
        },
        {
          id: 'heavy_armor',
          name_JP: '重鎧',
          name: 'heavy armor',
          category: 'sword',
          defense: '-6,3',
        },
        {
          id: 'hinted',
          name_JP: '道具',
          name: 'tool',
          category: '_resource',
          electricity: '2',
          trait: 'ToolHammer',
          tag: 'rareResource,throwWeapon,tourism',
        },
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
        {
          id: 'bow',
          name_JP: '弓',
          name: 'Bow',
          _parent: 'ranged',
          skill: 'weaponBow',
        },
        {
          id: 'cane',
          name_JP: '杖',
          name: 'Cane',
          _parent: 'ranged',
          skill: 'magicDevice',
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
        element('203', 'weaponBow', '弓術', 'Bow'),
        element('304', 'casting', '詠唱', 'Casting'),
        element('305', 'magicDevice', '魔道具', 'Magic Device'),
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
        { id: 'DMG', text_JP: 'ダメージ', text: 'Dmg' },
        { id: 'HIT', text_JP: '命中', text: 'Hit' },
        { id: 'DV', text_JP: 'DV', text: 'DV' },
        { id: 'PEN', text_JP: '貫通', text: 'Pen' },
        { id: 'additional_trait', text_JP: '追加特性', text: 'Added Traits' },
        { id: 'PV', text_JP: 'PV', text: 'PV' },
        { id: 'hint_TraitToolHammer', text_JP: '解体できる。', text: '' },
        { id: 'hint_TraitToolHammer2', text_JP: '解体できる2。', text: '' },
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

  it('decorates the name of a quality item but sorts by the plain name', () => {
    expect(byId('sword_x')).toMatchObject({
      name: '★《Fine Sword》',
      sortName: 'fine sword',
    });
    expect(byId('sword_x').search).toContain('fine sword');
    expect(byId('sword_x').search).not.toContain('★');
  });

  it('searches by both names', () => {
    expect(byId('spellbook').search).toContain('魔法書');
    expect(byId('spellbook').search).toContain('spellbook');
  });

  it('has stats for equipment only', () => {
    expect(byId('bow_x').stats).toEqual({
      dmg: '1d10',
      dmgAverage: 5.5,
      hit: 3,
      dv: 0,
      pv: 0,
      penetration: 20,
    });
    expect(byId('plain_sword').stats).not.toBeNull();
    expect(byId('kunai').stats).toBeNull();
    expect(byId('ore').stats).toBeNull();
  });

  it('has the flags of the chips, then addedTraits', () => {
    expect(byId('kunai').flags).toEqual([]);
    expect(byId('no_wish_tag').flags).toEqual(['noWish', 'noShop']);
    expect(byId('god_q4').flags).toEqual(['godArtifact']);
    expect(byId('exotic_x').flags).toEqual(['soldExotic']);
    expect(byId('drug_x').flags).toEqual(['soldDrug']);
    expect(byId('bonus_x').flags).toEqual(['addedTraits']);
  });

  it('has the same chips on the detail as the flags say', () => {
    expect(thingDetail(VERSION, 'no_wish_tag', 'en')!.chips).toEqual([
      'No wish',
      'Not sold in shops',
    ]);
    expect(thingDetail(VERSION, 'bonus_x', 'en')!.chips).toEqual([]);
  });

  it('has the nutrition and the hardness, or null when the thing has none', () => {
    expect(byId('ore')).toMatchObject({ nutrition: 20, hardness: 56 });
    expect(byId('kunai')).toMatchObject({ nutrition: null, hardness: 56 });
    expect(byId('spellbook')).toMatchObject({
      nutrition: null,
      hardness: null,
    });
  });

  it('lists the enchantment aliases of the elements column', () => {
    expect(byId('kunai').enchantAliases).toEqual(['eleImpact', 'critical']);
    expect(byId('spellbook').enchantAliases).toEqual([]);
    expect(byId('lightsaber').enchantAliases).toEqual(['force_weapon']);
  });

  it('offers the enchantments and the materials in both languages', () => {
    const impact = data.enchantOptions.find((o) => o.key === 'eleImpact');
    expect(impact).toEqual({
      key: 'eleImpact',
      displayName: 'Impact',
      nameJa: '衝撃',
      nameEn: 'Impact',
    });
    // An alias that is not an element is named by itself.
    expect(
      data.enchantOptions.find((o) => o.key === 'force_weapon')?.displayName
    ).toBe('force_weapon');
    expect(data.materialOptions).toEqual([
      { key: 'iron', displayName: 'iron', nameJa: '鉄', nameEn: 'iron' },
    ]);
  });

  it('lists the columns of things.csv with whether they are numeric', () => {
    const column = (name: string) =>
      data.rawColumns.find((c) => c.name === name);
    expect(column('value')?.numeric).toBe(true);
    expect(column('weight')?.numeric).toBe(true);
    expect(column('name')?.numeric).toBe(false);
    expect(column('elements')?.numeric).toBe(false);
    expect(column('unusedColumn')).toBeDefined();
    expect(column('***')).toBeUndefined();
    expect(column('__meta')).toBeUndefined();
  });

  it('has the stat labels of langGeneral in the page language', () => {
    expect(data.statLabels).toEqual({
      dmg: 'Dmg',
      hit: 'Hit',
      dv: 'DV',
      pv: 'PV',
      pen: 'Pen',
    });
    expect(thingListData(VERSION, 'ja').statLabels.dmg).toBe('ダメージ');
  });

  it('lists the used categories and their ancestors only', () => {
    expect(data.categories.find((c) => c.id === 'throw')).toEqual({
      id: 'throw',
      name: 'Throwing',
      label: 'Weapon > Ranged > Throwing',
      searchNames: ['投擲', 'Throwing', '遠隔', 'Ranged', '武器', 'Weapon'],
    });
    expect(data.categories.map((category) => category.id)).toEqual([
      'resource',
      '_resource',
      'weapon',
      'melee',
      'sword',
      'ranged',
      'throw',
      'bow',
      'cane',
    ]);
  });
});

describe('the initial placement of the list rows', () => {
  const PLACEMENT_VERSION = 'test-thing-page-placement';

  beforeAll(() => {
    registerVersionData(
      PLACEMENT_VERSION,
      {
        things: toCsv(THING_COLUMNS, [
          { id: 'placed', category: 'resource' },
          { id: 'unplaced', category: 'resource' },
          { id: 'block', category: 'resource' },
        ]),
        categories: toCsv(CATEGORY_COLUMNS, [{ id: 'resource' }]),
        materials: toCsv(MATERIAL_COLUMNS, []),
        elements: toCsv(ELEMENT_COLUMNS, []),
        blocks: toCsv(
          ['id', 'idThing', 'factory', 'components', 'category'],
          [
            {
              id: '1',
              idThing: 'block',
              factory: 'self',
              components: 'unplaced',
              category: 'resource',
            },
          ]
        ),
        zones: toCsv(['id', 'name_JP', 'name', 'tag'], [{ id: 'kapul' }]),
        zoneThings: toCsv(
          ['zone', 'lv', 'festival', 'thing', 'material', 'hidden', 'count'],
          [
            {
              zone: 'kapul',
              lv: '0',
              festival: '0',
              thing: 'placed',
              hidden: '0',
              count: '1',
            },
          ]
        ),
      },
      {}
    );
  });

  it('tells the placed things from the others, and leaves tiles out', () => {
    const list = thingListData(PLACEMENT_VERSION, 'en');
    expect(list.hasPlacementData).toBe(true);
    expect(list.rows.map((row) => [row.id, row.hasPlacement])).toEqual([
      ['placed', true],
      ['unplaced', false],
      ['b1', undefined],
    ]);
  });

  it('is unknown in a version without the zone tables', () => {
    const list = thingListData(VERSION, 'en');
    expect(list.hasPlacementData).toBe(false);
    expect(list.rows.filter((row) => 'hasPlacement' in row)).toEqual([]);
  });
});

describe('thingDetail', () => {
  it('returns undefined for an unknown id', () => {
    expect(thingDetail(VERSION, 'nothing', 'en')).toBeUndefined();
  });

  it('describes a thrown item without the base stats', () => {
    const detail = thingDetail(VERSION, 'kunai', 'en')!;
    expect(detail.name).toBe('throwing dagger');
    expect(detail.info).toEqual({
      categoryLabel: 'Weapon > Ranged > Throwing',
      categoryPath: [
        { id: 'weapon', name: 'Weapon' },
        { id: 'ranged', name: 'Ranged' },
        { id: 'throw', name: 'Throwing' },
      ],
      disassembly: { kind: 'none' },
      weightText: '1.5s',
      materialName: 'iron',
      value: 10,
      level: 11,
      chance: 1000,
      extras: [{ label: 'Hardness', value: '56' }],
      statLabels: { dmg: 'Dmg', hit: 'Hit', dv: 'DV', pv: 'PV', pen: 'Pen' },
      stats: null,
    });
    expect(detail.flavor).toBe('A foreign throwing weapon.');
    expect(detail.lines).toEqual([
      'It is made of iron.',
      'It is categorized as Throwing.',
      'It uses Throwing and Tactics skills.',
      'Suitable for throwing.',
    ]);
    expect(detail.enchants).toEqual(['Impact +25', 'Critical +30']);
  });

  it('has the stat labels of langGeneral', () => {
    expect(thingDetail(VERSION, 'bow_x', 'ja')!.info.statLabels).toEqual({
      dmg: 'ダメージ',
      hit: '命中',
      dv: 'DV',
      pv: 'PV',
      pen: '貫通',
    });
  });

  it('shows - for an empty material or category', () => {
    const info = thingDetail(VERSION, 'spellbook', 'en')!.info;
    expect(info.materialName).toBe('-');
    expect(thingDetail(VERSION, 'no_category', 'en')!.info.categoryLabel).toBe(
      '-'
    );
  });

  it('has the base stats among the info of an equipment, zeros included', () => {
    const detail = thingDetail(VERSION, 'bow_x', 'en')!;
    expect(detail.info.stats).toEqual({
      dmg: '1d10',
      hit: 3,
      dv: 0,
      pv: 0,
      penetration: 20,
    });
    expect(detail.info.extras).toEqual([]);
    expect(detail.raw.offense).toBe('1,10,3,0');
    expect(detail.lines).toEqual([
      'It is categorized as Bow.',
      'It uses Bow and Marksman skills.',
    ]);
  });

  it('writes the damage as the dice and the flat value, as the list does', () => {
    expect(thingDetail(VERSION, 'sword_x', 'en')!.info.stats).toEqual({
      dmg: '2d8+4',
      hit: 5,
      dv: 1,
      pv: 2,
      penetration: 0,
    });
  });

  it('has the stats of an equipment with only a penetration', () => {
    expect(thingDetail(VERSION, 'pen_ring', 'ja')!.info.stats).toEqual({
      dmg: '0',
      hit: 0,
      dv: 0,
      pv: 0,
      penetration: 50,
    });
  });

  it('keeps the sign of a negative penetration and stat as it is', () => {
    expect(thingDetail(VERSION, 'dull_blade', 'en')!.info.stats).toMatchObject({
      penetration: -10,
    });
    expect(thingDetail(VERSION, 'heavy_armor', 'en')!.info.stats).toMatchObject(
      {
        dv: -6,
        pv: 3,
      }
    );
  });

  it('treats a force_weapon without a value as 1, as the game parses it', () => {
    expect(thingDetail(VERSION, 'lightsaber', 'en')!.lines).toContain(
      'It uses Magic Device and Casting skills.'
    );
  });

  it('does not put the base stats in the description', () => {
    expect(thingDetail(VERSION, 'bow_x', 'en')).not.toHaveProperty(
      'equipmentStats'
    );
  });

  it('pairs a cane with casting', () => {
    expect(thingDetail(VERSION, 'cane_x', 'en')!.lines).toContain(
      'It uses Magic Device and Casting skills.'
    );
  });

  it('does not use marksman for a ranged trait in a melee category', () => {
    expect(thingDetail(VERSION, 'melee_gun', 'en')!.lines).toContain(
      'It uses Sword and Tactics skills.'
    );
  });

  it('pairs magic device with casting for a force weapon', () => {
    expect(thingDetail(VERSION, 'force_sword', 'en')!.lines).toContain(
      'It uses Magic Device and Casting skills.'
    );
  });

  it('writes the hint lines before tourism, throwing and rare resource', () => {
    expect(thingDetail(VERSION, 'hinted', 'en')!.lines).toEqual([
      'It is categorized as Material.',
      'generates 2',
      '解体できる。',
      '解体できる2。',
      'Tourism.',
      'Suitable for throwing.',
      'Rare.',
    ]);
  });

  it('uses the melee skill pair and the slot for a melee weapon', () => {
    const detail = thingDetail(VERSION, 'plain_sword', 'en')!;
    expect(detail.lines).toEqual([
      'It is categorized as Sword.',
      'It uses Sword and Tactics skills.',
      'It can be equipped to Hand.',
    ]);
  });

  it('shows nutrition and hardness for a non-equipment', () => {
    const detail = thingDetail(VERSION, 'ore', 'en')!;
    expect(detail.info.stats).toBeNull();
    expect(detail.info.extras).toEqual([
      { label: 'Nutrition', value: '20' },
      { label: 'Hardness', value: '56' },
    ]);
    expect(detail.enchants).toEqual([]);
    expect(detail.lines).toEqual([
      'It is made of iron.',
      'It is categorized as Material.',
      'consumes 3',
      '解体できる。',
      '解体できる2。',
      'Tourism.',
      'Rare.',
    ]);
  });

  it('shows generated electricity', () => {
    expect(thingDetail(VERSION, 'generator', 'ja')!.lines).toContain('発電4');
  });

  it('decorates the name by quality and equipment', () => {
    expect(thingDetail(VERSION, 'sword_x', 'ja')!.name).toBe('★《名剣》');
    expect(thingDetail(VERSION, 'spellbook', 'en')!.name).toBe('Spellbook');
  });

  it('has chips for noWish, quality 4 and noShop', () => {
    expect(thingDetail(VERSION, 'sword_x', 'en')!.chips).toEqual(['No wish']);
    expect(thingDetail(VERSION, 'no_wish_tag', 'en')!.chips).toEqual([
      'No wish',
      'Not sold in shops',
    ]);
    expect(thingDetail(VERSION, 'kunai', 'en')!.chips).toEqual([]);
  });

  it('has no wish chip for a god artifact or the ids the wish switch lets through', () => {
    expect(thingDetail(VERSION, 'chipped', 'en')!.chips).toEqual([
      'Not sold in shops',
      'God artifact',
    ]);
    expect(thingDetail(VERSION, 'god_q4', 'en')!.chips).toEqual([
      'God artifact',
    ]);
    for (const id of ['medal', 'plat', 'money', 'money2']) {
      expect(thingDetail(VERSION, id, 'en')!.chips).toEqual([]);
    }
  });

  it('has the fixed chip of the shop that stocks it, unless noShop', () => {
    expect(thingDetail(VERSION, 'exotic_x', 'en')!.chips).toEqual([
      'Sold in Mifu Village / Nefu Village',
    ]);
    expect(thingDetail(VERSION, 'exotic_x', 'ja')!.chips).toEqual([
      'ミフの里・ネフの里で販売',
    ]);
    expect(thingDetail(VERSION, 'drug_x', 'en')!.chips).toEqual([
      'Sold by drug dealers',
    ]);
    expect(thingDetail(VERSION, 'drug_x', 'ja')!.chips).toEqual(['売人が販売']);
    expect(thingDetail(VERSION, 'exotic_zero', 'en')!.chips).toEqual([]);
    expect(thingDetail(VERSION, 'drug_zero', 'en')!.chips).toEqual([]);
    expect(thingDetail(VERSION, 'drug_noshop', 'en')!.chips).toEqual([
      'Not sold in shops',
    ]);
  });

  it('lists the craft bonuses under the added traits heading', () => {
    const detail = thingDetail(VERSION, 'bonus_x', 'en')!;
    expect(detail.addedTraits).toEqual(['Impact +10', 'Critical +50']);
    expect(detail.addedTraitsHeading).toBe('Added Traits');
    expect(detail.enchants).toEqual([]);
    expect(thingDetail(VERSION, 'kunai', 'en')!.addedTraits).toEqual([]);
  });

  it('names an item without an English name after its id', () => {
    expect(thingDetail(VERSION, 'spellbook', 'en')!.name).toBe('Spellbook');
  });

  it('returns every column of the row as the CSV text, in the header order', () => {
    const raw = thingDetail(VERSION, 'kunai', 'en')!.raw;
    expect(Object.keys(raw)).toEqual([...THING_COLUMNS]);
    expect(raw).toMatchObject({
      id: 'kunai',
      LV: '11',
      quality: '',
      weight: '1500',
      offense: '1,6,2,3',
      unusedColumn: '',
      '***': '',
    });
    expect(Object.values(raw).every((v) => typeof v === 'string')).toBe(true);
  });

  it('keeps the typed columns as numbers beside the raw text', () => {
    const row = thingById(VERSION, 'kunai')!;
    expect(row.LV).toBe(11);
    expect(row.quality).toBe(0);
  });
});

describe('enchantValuesOf', () => {
  it('reads an element without a value as 1', () => {
    expect([
      ...enchantValuesOf('force_weapon,eleImpact/25,critical/-3'),
    ]).toEqual([
      ['force_weapon', 1],
      ['eleImpact', 25],
      ['critical', -3],
    ]);
  });

  it('takes the last value of an alias that appears twice', () => {
    expect(enchantValuesOf('rare/30,comfort/70,rare/80').get('rare')).toBe(80);
  });

  it('is empty for an empty column', () => {
    expect(enchantValuesOf('').size).toBe(0);
  });
});

describe('thingExtraOf', () => {
  let rawColumns: ThingListData['rawColumns'];
  beforeAll(() => {
    rawColumns = thingListData(VERSION, 'en').rawColumns;
  });

  it('has the value of each element, 1 for one written without a value', () => {
    expect(thingExtraOf(VERSION, 'kunai', rawColumns)?.enchantValues).toEqual({
      eleImpact: 25,
      critical: 30,
    });
    expect(
      thingExtraOf(VERSION, 'lightsaber', rawColumns)?.enchantValues
    ).toEqual({ force_weapon: 1 });
  });

  it('has the cells of things.csv, a number for a numeric column', () => {
    const raw = thingExtraOf(VERSION, 'kunai', rawColumns)!.raw;
    expect(raw.id).toBe('kunai');
    expect(raw.elements).toBe('eleImpact/25,critical/30');
    expect(raw.value).toBe(10);
    expect(raw.weight).toBe(1500);
  });

  it('has null for an empty cell of a numeric column', () => {
    expect(thingExtraOf(VERSION, 'kunai', rawColumns)!.raw.quality).toBeNull();
  });

  it('is undefined for an unknown id', () => {
    expect(thingExtraOf(VERSION, 'nothing', rawColumns)).toBeUndefined();
  });
});

describe('thingCategoryPageIds', () => {
  it('lists the categories of the things and their ancestors in the order of categories.csv', () => {
    expect(thingCategoryPageIds(VERSION)).toEqual([
      'resource',
      '_resource',
      'weapon',
      'melee',
      'sword',
      'ranged',
      'throw',
      'bow',
      'cane',
    ]);
  });
});

describe('thingCategoryPageData', () => {
  it('has the subtree of a middle category', () => {
    const page = thingCategoryPageData(VERSION, 'weapon', 'en')!;
    expect(page.name).toBe('Weapon');
    expect(page.ancestors).toEqual([]);
    expect(page.children).toEqual([
      { id: 'melee', name: 'Melee', count: 8 },
      { id: 'ranged', name: 'Ranged', count: 3 },
    ]);
    expect(page.list.rows.map((row) => row.id)).toContain('kunai');
    expect(page.list.rows.map((row) => row.id)).toContain('sword_x');
    expect(page.list.rows.map((row) => row.id)).not.toContain('ore');
    expect(
      page.list.rows.every((row) => row.categoryPath.includes('weapon'))
    ).toBe(true);
  });

  it('offers only the descendants as the category filter', () => {
    const page = thingCategoryPageData(VERSION, 'weapon', 'en')!;
    expect(page.list.categories.map((c) => c.id).sort()).toEqual([
      'bow',
      'cane',
      'melee',
      'ranged',
      'sword',
      'throw',
    ]);
  });

  it('has the ancestors from the top for a leaf, and no children', () => {
    const page = thingCategoryPageData(VERSION, 'sword', 'ja')!;
    expect(page.name).toBe('剣');
    expect(page.ancestors).toEqual([
      { id: 'weapon', name: '武器' },
      { id: 'melee', name: '近接' },
    ]);
    expect(page.children).toEqual([]);
    expect(page.list.categories).toEqual([]);
  });

  it('is undefined for a category without a thing or an unknown id', () => {
    expect(thingCategoryPageData(VERSION, 'unused', 'en')).toBeUndefined();
    expect(thingCategoryPageData(VERSION, 'nope', 'en')).toBeUndefined();
  });

  it('limits the options of the enchantments to the things of the page', () => {
    const page = thingCategoryPageData(VERSION, 'resource', 'en')!;
    expect(page.list.enchantOptions.map((o) => o.key)).toContain('nutrition');
    expect(page.list.enchantOptions.map((o) => o.key)).not.toContain(
      'eleImpact'
    );
  });

  it('gives the detail the category path with ids', () => {
    expect(thingDetail(VERSION, 'kunai', 'en')!.info.categoryPath).toEqual([
      { id: 'weapon', name: 'Weapon' },
      { id: 'ranged', name: 'Ranged' },
      { id: 'throw', name: 'Throwing' },
    ]);
  });
});

describe('thingPageIds', () => {
  beforeAll(() => {
    registerVersionData(
      TILE_VERSION,
      {
        things: toCsv(THING_COLUMNS, [
          { id: 'kunai', category: 'resource' },
          { id: 'wall', category: 'resource' },
        ]),
        categories: toCsv(CATEGORY_COLUMNS, [{ id: 'resource' }]),
        materials: toCsv(MATERIAL_COLUMNS, []),
        elements: toCsv(ELEMENT_COLUMNS, []),
        langGeneral: toCsv(LANG_COLUMNS, []),
        blocks: toCsv(
          ['id', 'factory', 'components', 'idThing', 'category'] as const,
          [
            {
              id: '1',
              factory: 'self',
              components: 'kunai',
              idThing: 'wall',
              category: 'resource',
            },
          ]
        ),
      },
      {}
    );
  });

  it('lists the things except the templates, and the tiles', () => {
    expect(thingPageIds(TILE_VERSION)).toEqual(['kunai', 'b1']);
  });

  it('has the same ids as the list', () => {
    expect(thingPageIds(TILE_VERSION)).toEqual(
      thingListData(TILE_VERSION, 'en').rows.map(({ id }) => id)
    );
  });
});

describe('thingMetaDescription', () => {
  const descriptionOf = (id: string, locale: string) =>
    thingMetaDescription(thingDetail(VERSION, id, locale)!, locale);

  it('puts the flavor text before the summary with the category path', () => {
    expect(descriptionOf('kunai', 'en')).toBe(
      'A foreign throwing weapon. Material, value and other basic information on the Elin item "throwing dagger" (Weapon > Ranged > Throwing), with its crafting recipes and initial placements where it has any.'
    );
    expect(descriptionOf('kunai', 'ja')).toBe(
      '異国の投擲武器だ。Elinのアイテム「投げナイフ」(武器 > 遠隔 > 投擲)の素材や価格などの基本情報。クラフトレシピや初期配置があれば、それも載せている。'
    );
  });

  it('ends a flavor text that has no punctuation before the summary', () => {
    expect(descriptionOf('ore', 'en')).toMatch(/^A lump of ore\. Material, /);
  });

  it('replaces a trailing comma of a flavor text with a period', () => {
    expect(descriptionOf('ore', 'ja')).toMatch(/^鉱石の塊。Elinのアイテム/);
  });

  it('replaces a trailing ASCII comma too', () => {
    expect(descriptionOf('spellbook', 'en')).toMatch(
      /^Made by Cyber Dome Inc\. Material, /
    );
  });

  it('is only the summary without a flavor text', () => {
    expect(descriptionOf('plain_sword', 'en')).toMatch(
      /^Material, value and other basic information on the Elin item "sword"/
    );
  });

  it('shows a dash for a thing without a category', () => {
    expect(descriptionOf('no_category', 'ja')).toContain('「無分類」(-)');
  });
});

describe('thingPageUrl', () => {
  it('encodes the id in the EA URL of the language', () => {
    expect(thingPageUrl('en', 'awning ')).toBe(
      'https://elin.pocke.me/en/EA/things/awning%20'
    );
  });
});
