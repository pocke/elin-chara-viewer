import { beforeAll, describe, expect, it } from 'vitest';
import { registerVersionData } from '../db';
import { toCsv } from '../testing/csv';
import {
  Ability,
  abilityDisplayName,
  abilityIndex,
  abilityToSearchKey,
  resolveAbility,
} from './ability';
import { type ElementRow, elementByAlias } from './element';

const VERSION = 'test-ability';

const COLUMNS = {
  elements: [
    'id',
    'alias',
    'name_JP',
    'name',
    'altname_JP',
    'altname',
    'aliasRef',
    'parentFactor',
    'lvFactor',
    'encFactor',
    'mtp',
    'LV',
    'chance',
    'value',
    'sort',
    'group',
    'category',
    'abilityType',
    'eleP',
    'cooldown',
    'charge',
    'radius',
    'max',
    'partySkill',
    'cost',
    'tag',
    'detail_JP',
    'detail',
  ],
  charas: [
    'id',
    '_id',
    'name_JP',
    'name',
    'aka_JP',
    'aka',
    'sort',
    '_idRenderData',
    'tiles',
    'LV',
    'quality',
    'race',
    'job',
    'tactics',
    'elements',
    'aiParam',
    'tag',
    'trait',
    'actCombat',
    'mainElement',
  ],
  races: [
    'id',
    'name_JP',
    'name',
    'playable',
    'life',
    'mana',
    'vigor',
    'DV',
    'PV',
    'PDR',
    'EDR',
    'EP',
    'STR',
    'END',
    'DEX',
    'PER',
    'LER',
    'WIL',
    'MAG',
    'CHA',
    'SPD',
    'INT',
    'martial',
    'pen',
    'figure',
    'geneCap',
    'material',
    'corpse',
    'blood',
    'sex',
    'age',
    'height',
    'breeder',
    'food',
    'detail_JP',
    'detail',
  ],
} as const;

type Table = keyof typeof COLUMNS;

const csv = <T extends Table>(
  table: T,
  rows: Partial<Record<(typeof COLUMNS)[T][number], string>>[]
): string => toCsv<(typeof COLUMNS)[T][number]>(COLUMNS[table], rows);

const element = (alias: string) => {
  const found = elementByAlias(VERSION, alias);
  if (!found) throw new Error(`Test element not found: ${alias}`);
  return found;
};

const ability = (alias: string) => new Ability(VERSION, element(alias).row);

const chara = (id: string, actCombat: string, mainElement?: string) => ({
  id,
  name_JP: `${id}_ja`,
  name: id,
  race: 'norland',
  actCombat,
  mainElement,
});

beforeAll(() => {
  registerVersionData(
    VERSION,
    {
      elements: csv('elements', [
        {
          id: '910',
          alias: 'eleFire',
          name_JP: '火',
          name: 'Fire',
          altname_JP: '炎,火,炎',
          altname: 'Flame,Fire,Flame',
          tag: 'hand,bolt,ball',
        },
        {
          id: '911',
          alias: 'eleCold',
          name_JP: '冷気',
          name: 'Cold',
          altname_JP: '冷気,冷気,冷気',
          altname: 'Cold,Cold,Cold',
        },
        // Base rows
        {
          id: '50000',
          alias: 'ball_',
          name_JP: '球',
          name: 'Ball',
          group: 'SPELL',
          category: 'ability',
        },
        {
          id: '50100',
          alias: 'ball_Fire',
          name_JP: '球',
          name: 'Ball',
          aliasRef: 'eleFire',
          group: 'SPELL',
          category: 'ability',
          detail_JP: '火の球を放つ',
          detail: 'Fires a ball',
        },
        {
          id: '50101',
          alias: 'ball_Cold',
          name_JP: '球',
          name: 'Ball',
          aliasRef: 'eleCold',
          group: 'SPELL',
          category: 'ability',
        },
        {
          id: '50200',
          alias: 'SpMeteor',
          name_JP: 'メテオ',
          name: 'Meteor',
          aliasRef: 'eleFire',
          group: 'SPELL',
          category: 'ability',
        },
        {
          id: '50300',
          alias: 'ActCharge',
          name_JP: '突進',
          name: 'Charge',
          group: 'ABILITY',
          category: 'ability',
          abilityType: 'attack',
          cost: '5',
        },
        // The chara uses it though the category is empty.
        {
          id: '50400',
          alias: 'ActRestrain',
          name_JP: '拘束',
          name: 'Restrain',
          group: 'ABILITY',
        },
        // The only chara that uses this has lowercase element.
        {
          id: '50500',
          alias: 'missile_Cold',
          name_JP: 'ミサイル',
          name: 'Missile',
          aliasRef: 'eleCold',
          group: 'SPELL',
        },
        {
          id: '50600',
          alias: 'missile_',
          name_JP: 'ミサイル',
          name: 'Missile',
          group: 'SPELL',
        },
        // Internal row nobody uses.
        {
          id: '50700',
          alias: 'TaskMine',
          name_JP: '採掘',
          name: 'Mine',
          group: 'ABILITY',
        },
      ]),
      races: csv('races', [
        { id: 'norland', name_JP: 'ノーランド', name: 'Norland' },
      ]),
      charas: csv('charas', [
        chara('restrainer', 'ActRestrain/50,ActCharge'),
        chara('party_restrainer', 'ActRestrain/50/p'),
        chara('both', 'ActRestrain,ActRestrain/20/p'),
        chara('twice', 'ActRestrain/10,ActRestrain/20'),
        chara('caster', 'ball_Fire,missile_cold/30'),
        chara('variant_caster', 'ball_', 'Fire,Cold'),
        chara('unknown', 'ball_foo,Unknown'),
        chara('base_only', 'ball_'),
      ]),
    },
    {}
  );
});

describe('resolveAbility', () => {
  it('joins the name and the element part', () => {
    expect(
      resolveAbility(VERSION, { name: 'ball_', element: 'eleFire' })?.alias
    ).toBe('ball_Fire');
  });

  it('finds an element-less ability by its name', () => {
    expect(
      resolveAbility(VERSION, { name: 'ActRestrain', element: null })?.alias
    ).toBe('ActRestrain');
  });

  it('ignores letter case', () => {
    expect(
      resolveAbility(VERSION, { name: 'missile_', element: 'eleCold' })?.alias
    ).toBe('missile_Cold');
    expect(
      resolveAbility(VERSION, { name: 'actrestrain', element: null })?.alias
    ).toBe('ActRestrain');
  });

  it('returns undefined for a name that no row has', () => {
    expect(
      resolveAbility(VERSION, { name: 'ball_', element: 'eleFoo' })
    ).toBeUndefined();
    expect(
      resolveAbility(VERSION, { name: 'Unknown', element: null })
    ).toBeUndefined();
  });

  it('returns undefined when it resolves to a base row', () => {
    expect(
      resolveAbility(VERSION, { name: 'ball_', element: null })
    ).toBeUndefined();
  });
});

describe('abilityToSearchKey', () => {
  it('joins the name, the element and the party flag', () => {
    expect(
      abilityToSearchKey({ name: 'ball_', element: 'eleFire', party: true })
    ).toBe('ball_:eleFire:true');
    expect(
      abilityToSearchKey({ name: 'ActRestrain', element: null, party: false })
    ).toBe('ActRestrain::false');
  });
});

describe('abilityDisplayName', () => {
  it('composes the base name and the element', () => {
    expect(
      abilityDisplayName(VERSION, { name: 'ball_', element: 'eleFire' }, 'ja')
    ).toBe(element('ball_').abilityName(element('eleFire'), 'ja'));
  });

  it('uses the element name alone for an element-less ability', () => {
    expect(
      abilityDisplayName(VERSION, { name: 'ActRestrain', element: null }, 'en')
    ).toBe('Restrain');
  });

  it('falls back to the raw name when no row has it', () => {
    expect(
      abilityDisplayName(VERSION, { name: 'Unknown', element: null }, 'en')
    ).toBe('Unknown');
  });
});

describe('abilityIndex rows', () => {
  const aliases = () => abilityIndex(VERSION).rows.map((row) => row.alias);

  it('includes rows whose category is ability', () => {
    expect(aliases()).toEqual(
      expect.arrayContaining([
        'ball_Fire',
        'ball_Cold',
        'SpMeteor',
        'ActCharge',
      ])
    );
  });

  it('includes a row without the category that a chara uses', () => {
    expect(aliases()).toContain('ActRestrain');
    expect(aliases()).toContain('missile_Cold');
  });

  it('excludes unused internal rows and base rows', () => {
    expect(aliases()).not.toContain('TaskMine');
    expect(aliases()).not.toContain('ball_');
    expect(aliases()).not.toContain('missile_');
  });
});

describe('abilityIndex usages', () => {
  const usage = (alias: string) => abilityIndex(VERSION).usages.get(alias);
  const ids = (charas: { id: string }[] | undefined) =>
    charas?.map((c) => c.id).sort();

  it('splits the charas into normal and party', () => {
    expect(ids(usage('ActRestrain')?.normal)).toEqual([
      'both',
      'restrainer',
      'twice',
    ]);
    expect(ids(usage('ActRestrain')?.party)).toEqual([
      'both',
      'party_restrainer',
    ]);
  });

  it('lists a chara once per group', () => {
    expect(
      usage('ActRestrain')?.normal.filter((c) => c.id === 'twice')
    ).toHaveLength(1);
  });

  it('counts the variants instead of the chara itself', () => {
    expect(ids(usage('ball_Fire')?.normal)).toEqual([
      'caster',
      'variant_caster---eleFire',
    ]);
    expect(ids(usage('ball_Cold')?.normal)).toEqual([
      'variant_caster---eleCold',
    ]);
  });

  it('resolves a lowercase element part', () => {
    expect(ids(usage('missile_Cold')?.normal)).toEqual(['caster']);
  });

  it('keeps the name and the element of the chara abilities', () => {
    expect(usage('ball_Fire')?.refs).toEqual([
      { name: 'ball_', element: 'eleFire' },
    ]);
    expect(usage('ActRestrain')?.refs).toEqual([
      { name: 'ActRestrain', element: null },
    ]);
  });

  it('has no usage for a row that no chara uses', () => {
    expect(usage('ActCharge')?.normal.map((c) => c.id)).toEqual(['restrainer']);
    expect(usage('SpMeteor')).toBeUndefined();
  });
});

describe('Ability', () => {
  it('names an attribute row after the base row and the attribute', () => {
    expect(ability('ball_Fire').name('ja')).toBe(
      element('ball_').abilityName(element('eleFire'), 'ja')
    );
    expect(ability('ball_Fire').name('en')).toBe(
      element('ball_').abilityName(element('eleFire'), 'en')
    );
  });

  it('keeps the own name of a row that is not an attribute variant', () => {
    expect(ability('SpMeteor').name('en')).toBe('Meteor');
    expect(ability('ActCharge').name('ja')).toBe('突進');
  });

  it('takes the attribute from aliasRef when it is an ele element', () => {
    expect(ability('ball_Fire').attribute()?.alias).toBe('eleFire');
    expect(ability('SpMeteor').attribute()?.alias).toBe('eleFire');
  });

  it('has no attribute when aliasRef is empty', () => {
    expect(ability('ActCharge').attribute()).toBeUndefined();
  });

  it('tells a spell from an ability by the group', () => {
    expect(ability('SpMeteor').kind()).toBe('spell');
    expect(ability('ActCharge').kind()).toBe('ability');
  });

  it('reads the detail by language', () => {
    expect(ability('ball_Fire').detail('ja')).toBe('火の球を放つ');
    expect(ability('ball_Fire').detail('en')).toBe('Fires a ball');
  });
});

describe('Ability cost', () => {
  const withRow = (alias: string, overrides: Partial<ElementRow>) =>
    new Ability(VERSION, { ...element(alias).row, ...overrides });

  it('costs MP for a spell and SP for an ability', () => {
    expect(ability('SpMeteor').costType()).toBe('mp');
    expect(ability('ActCharge').costType()).toBe('sp');
  });

  it('reads the first value of the cost column as the base cost', () => {
    expect(withRow('ActCharge', { cost: '12,3' }).baseCost()).toBe(12);
  });

  it('has no cost when the column is empty or 0', () => {
    expect(withRow('ActCharge', { cost: '' }).baseCost()).toBe(0);
    expect(withRow('ActCharge', { cost: '0' }).baseCost()).toBe(0);
  });
});

describe('Ability gene', () => {
  const withRow = (overrides: Partial<ElementRow>) =>
    new Ability(VERSION, {
      ...element('ActCharge').row,
      category: 'ability',
      geneSlot: 1,
      aliasRef: '',
      ...overrides,
    });

  it('is yes for an ability category row with a gene slot', () => {
    expect(withRow({}).geneDrop()).toBe('yes');
    expect(withRow({ geneSlot: 0 }).geneDrop()).toBe('yes');
  });

  it('is no when the category is not ability', () => {
    expect(withRow({ category: '' }).geneDrop()).toBe('no');
  });

  it('is no when the gene slot is negative', () => {
    expect(withRow({ geneSlot: -1 }).geneDrop()).toBe('no');
  });

  it('is no when the aliasRef is eleCat', () => {
    expect(withRow({ aliasRef: 'eleCat' }).geneDrop()).toBe('no');
  });

  it('is no for an ability that NPCs are not made to use', () => {
    expect(withRow({ group: 'ABILITY', abilityType: '' }).geneDrop()).toBe(
      'no'
    );
  });

  it('is yes for a spell even when NPCs are not made to use it', () => {
    expect(withRow({ group: 'SPELL', abilityType: '' }).geneDrop()).toBe('yes');
  });

  it('is maniOnly for an ability NPCs are not made to use with gene_mani', () => {
    expect(
      withRow({
        group: 'ABILITY',
        abilityType: '',
        tag: 'gene_mani',
      }).geneDrop()
    ).toBe('maniOnly');
  });

  it('costs the FP of the same formula when it cannot drop as a gene', () => {
    expect(withRow({ geneSlot: -1, cost: '10' }).geneCost()).toBe(10);
    expect(withRow({ category: '', cost: '0' }).geneCost()).toBe(8);
  });

  it('costs 8 FP plus 2 per 10 of the base cost, rounded down', () => {
    expect(withRow({ cost: '4' }).geneCost()).toBe(8);
    expect(withRow({ cost: '10' }).geneCost()).toBe(10);
    expect(withRow({ cost: '25' }).geneCost()).toBe(12);
  });

  describe('through a gene_mani gene', () => {
    const maniRow = (alias: string, overrides: Partial<ElementRow>) =>
      new Ability(VERSION, {
        ...element(alias).row,
        geneSlot: -1,
        tag: 'gene_mani',
        ...overrides,
      });

    it('is mani only even with a negative gene slot', () => {
      expect(maniRow('ActCharge', {}).geneDrop()).toBe('maniOnly');
    });

    it('costs the same formula as FP when only a gene_mani gene carries it', () => {
      expect(maniRow('ActCharge', { cost: '35' }).geneCost()).toBe(14);
      expect(maniRow('ActCharge', { cost: '5' }).geneCost()).toBe(8);
    });

    it('is no when the aliasRef is mold', () => {
      expect(
        maniRow('ActCharge', { aliasRef: 'mold', category: '' }).geneDrop()
      ).toBe('no');
    });

    it('is mani only for an attribute row only when the attribute has the type in its tag', () => {
      expect(maniRow('ball_Fire', {}).geneDrop()).toBe('maniOnly');
      expect(maniRow('ball_Cold', {}).geneDrop()).toBe('no');
    });

    it('is mani only without the attribute tag check for a row with an id up to 10000', () => {
      expect(maniRow('SpMeteor', { id: '10000' }).geneDrop()).toBe('maniOnly');
      expect(maniRow('SpMeteor', { id: '10001' }).geneDrop()).toBe('no');
    });

    it('is mani only without the attribute tag check for a row of another category', () => {
      expect(maniRow('ball_Cold', { category: '' }).geneDrop()).toBe(
        'maniOnly'
      );
    });
  });
});

describe('Ability#usedGeneSlot', () => {
  const withRow = (overrides: Partial<ElementRow>) =>
    new Ability(VERSION, {
      ...element('ActCharge').row,
      category: 'ability',
      aliasRef: '',
      ...overrides,
    });

  it('is 1 for a row that only a gene_mani gene carries', () => {
    expect(withRow({ geneSlot: -1, tag: 'gene_mani' }).usedGeneSlot()).toBe(1);
  });

  it('is the gene slot of a row that becomes a gene on its own', () => {
    expect(withRow({ geneSlot: 2, tag: 'gene_mani' }).usedGeneSlot()).toBe(2);
    expect(withRow({ geneSlot: 1 }).usedGeneSlot()).toBe(1);
  });

  it('is 1 for a mani only row even with a larger gene slot', () => {
    expect(
      withRow({ category: '', geneSlot: 2, tag: 'gene_mani' }).usedGeneSlot()
    ).toBe(1);
  });

  it('is the gene slot of a row that is no gene, including a gene_mani row', () => {
    expect(withRow({ geneSlot: -1 }).usedGeneSlot()).toBe(-1);
    expect(
      withRow({
        category: '',
        aliasRef: 'mold',
        geneSlot: -1,
        tag: 'gene_mani',
      }).usedGeneSlot()
    ).toBe(-1);
    expect(withRow({ aliasRef: 'eleCat', geneSlot: 1 }).usedGeneSlot()).toBe(1);
  });
});
