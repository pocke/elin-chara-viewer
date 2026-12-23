import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from './db';
import { toCsv } from './testing/csv';
import { thingDetail } from './thingPage';

const VERSION = 'test-thing-disassembly';

const THING_COLUMNS = [
  'id',
  'name_JP',
  'name',
  'category',
  'quality',
  'trait',
  'components',
  'defMat',
] as const;
const CATEGORY_COLUMNS = ['id', 'name_JP', 'name', '_parent', 'slot', 'skill'];
const MATERIAL_COLUMNS = [
  'id',
  'alias',
  'name_JP',
  'name',
  'category',
  'hardness',
];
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

beforeAll(() => {
  registerVersionData(
    VERSION,
    {
      things: toCsv(THING_COLUMNS, [
        { id: 'plank', name_JP: '板', name: 'plank', category: 'resource' },
        {
          id: 'table',
          name_JP: '机',
          name: 'table',
          category: 'furniture',
          components: 'plank/2,nail',
          defMat: 'oak',
        },
        {
          id: 'arrow',
          name_JP: '矢',
          name: 'arrow',
          category: 'resource',
          trait: 'AmmoArrow',
          components: 'plank',
          defMat: 'oak',
        },
        {
          id: 'sword',
          name_JP: '剣',
          name: 'sword',
          category: 'blade',
          components: 'ingot',
          defMat: 'iron',
        },
        {
          id: 'relic',
          name_JP: '遺物',
          name: 'relic',
          category: 'furniture',
          quality: '4',
          components: 'plank',
        },
        {
          id: 'trap',
          name_JP: '罠',
          name: 'trap',
          category: 'furniture',
          trait: 'Trap',
          components: 'plank',
        },
        {
          id: 'ghost',
          name_JP: '幻',
          name: 'ghost',
          category: 'furniture',
          components: '-',
        },
        {
          id: '934',
          name_JP: '特別な灯',
          name: 'special lamp',
          category: 'lightsource',
        },
        {
          id: 'cookie_x',
          name_JP: 'クッキー',
          name: 'cookie',
          category: 'meal_cookie',
        },
      ]),
      categories: toCsv(CATEGORY_COLUMNS, [
        { id: 'resource', name_JP: '資源', name: 'Resource' },
        { id: 'furniture', name_JP: '家具', name: 'Furniture' },
        { id: 'lightsource', name_JP: '照明', name: 'Light', slot: 'hand' },
        { id: 'blade', name_JP: '刃', name: 'Blade', slot: 'hand' },
        { id: 'meal_cookie', name_JP: 'クッキー', name: 'Cookie' },
        { id: 'meal_cake', name_JP: 'ケーキ', name: 'Cake' },
      ]),
      materials: toCsv(MATERIAL_COLUMNS, [
        { id: '1', alias: 'oak', name_JP: '樫', name: 'oak', category: 'wood' },
        {
          id: '2',
          alias: 'iron',
          name_JP: '鉄',
          name: 'iron',
          category: 'ore',
        },
      ]),
      elements: toCsv(ELEMENT_COLUMNS, []),
    },
    {}
  );
});

const disassembly = (id: string, locale = 'en') =>
  thingDetail(VERSION, id, locale)!.info.disassembly;

describe('the disassembly of a thing detail', () => {
  it('links the thing that comes out with its display name and the chance', () => {
    expect(disassembly('table')).toEqual({
      kind: 'thing',
      id: 'plank',
      name: 'plank',
      chance: '90.9%',
    });
    expect(disassembly('table', 'ja')).toMatchObject({ name: '板' });
  });

  it('is the material base form for an equipment, even an ammo', () => {
    expect(disassembly('sword')).toEqual({ kind: 'base' });
    expect(disassembly('arrow')).toEqual({ kind: 'base' });
  });

  it('is impossible for an artifact quality and for a trap', () => {
    expect(disassembly('relic')).toEqual({ kind: 'impossible' });
    expect(disassembly('trap')).toEqual({ kind: 'impossible' });
  });

  it('is none for a thing with no components', () => {
    expect(disassembly('ghost')).toEqual({ kind: 'none' });
  });

  it('links the two categories for 934, only those that have a page', () => {
    expect(disassembly('934', 'ja')).toEqual({
      kind: 'cookieOrCake',
      chance: '90.9%',
      categories: [
        { id: 'meal_cookie', name: 'クッキー', linked: true },
        { id: 'meal_cake', name: 'ケーキ', linked: false },
      ],
    });
  });
});
