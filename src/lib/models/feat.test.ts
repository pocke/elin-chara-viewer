import { beforeAll, describe, expect, it } from 'vitest';
import { all, registerVersionData } from '../db';
import { toCsv } from '../testing/csv';
import { ElementSchema } from './element';
import { Feat } from './feat';

const VERSION = 'test-feat';

const COLUMNS = [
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
  'type',
  'eleP',
  'cooldown',
  'charge',
  'radius',
  'max',
  'partySkill',
  'cost',
  'geneSlot',
  'tag',
  'aliasRef',
] as const;

const feat = (alias: string) => {
  const row = all(VERSION, 'elements', ElementSchema).find(
    (r) => r.alias === alias
  );
  if (!row) throw new Error(`Test feat not found: ${alias}`);
  return new Feat(VERSION, row);
};

beforeAll(() => {
  registerVersionData(
    VERSION,
    {
      elements: toCsv(COLUMNS, [
        { id: '1', alias: 'featPlain', type: 'Feat', cost: '3', geneSlot: '1' },
        {
          id: '2',
          alias: 'featZeroSlot',
          type: 'Feat',
          cost: '3',
          geneSlot: '0',
        },
        {
          id: '3',
          alias: 'featNoSlot',
          type: 'Feat',
          cost: '3',
          geneSlot: '-1',
        },
        { id: '4', alias: 'featFree', type: 'Feat', cost: '0', geneSlot: '1' },
        {
          id: '5',
          alias: 'featMani',
          type: 'Feat',
          cost: '3',
          geneSlot: '-1',
          tag: 'gene_mani',
        },
        {
          id: '6',
          alias: 'featManiFree',
          type: 'Feat',
          cost: '0',
          geneSlot: '-1',
          tag: 'gene_mani',
        },
        {
          id: '8',
          alias: 'featManiSlot',
          type: 'Feat',
          cost: '0',
          geneSlot: '2',
          tag: 'gene_mani',
        },
        {
          id: '9',
          alias: 'featManiMold',
          type: 'Feat',
          cost: '3',
          geneSlot: '-1',
          tag: 'gene_mani',
          aliasRef: 'mold',
        },
        {
          id: '7',
          alias: 'featManiPlain',
          type: 'Feat',
          cost: '3',
          geneSlot: '1',
          tag: 'gene_mani',
        },
      ]),
    },
    {}
  );
});

describe('Feat#geneDrop', () => {
  it('is yes with a positive cost and a gene slot', () => {
    expect(feat('featPlain').geneDrop()).toBe('yes');
    expect(feat('featZeroSlot').geneDrop()).toBe('yes');
  });

  it('is no with a negative gene slot or a zero cost', () => {
    expect(feat('featNoSlot').geneDrop()).toBe('no');
    expect(feat('featFree').geneDrop()).toBe('no');
  });

  it('is mani only for a gene_mani feat that is no gene otherwise', () => {
    expect(feat('featMani').geneDrop()).toBe('maniOnly');
    expect(feat('featManiFree').geneDrop()).toBe('maniOnly');
  });

  it('is yes for a gene_mani feat that is a gene otherwise', () => {
    expect(feat('featManiPlain').geneDrop()).toBe('yes');
  });
});

describe('Feat#geneCost', () => {
  it('is 5 FP per cost', () => {
    expect(feat('featPlain').geneCost()).toBe(15);
  });

  it('is the same for a feat that cannot become a gene', () => {
    expect(feat('featNoSlot').geneCost()).toBe(15);
    expect(feat('featFree').geneCost()).toBe(0);
  });

  it('is the same for a feat that only a gene_mani gene carries', () => {
    expect(feat('featMani').geneCost()).toBe(15);
    expect(feat('featManiFree').geneCost()).toBe(0);
  });
});

describe('Feat#usedGeneSlot', () => {
  it('is 1 for a feat that only a gene_mani gene carries', () => {
    expect(feat('featMani').usedGeneSlot()).toBe(1);
    expect(feat('featManiFree').usedGeneSlot()).toBe(1);
  });

  it('is 1 for a mani only feat even with a larger gene slot', () => {
    expect(feat('featManiSlot').geneDrop()).toBe('maniOnly');
    expect(feat('featManiSlot').usedGeneSlot()).toBe(1);
  });

  it('is the gene slot of a feat that becomes a gene on its own', () => {
    expect(feat('featPlain').usedGeneSlot()).toBe(1);
    expect(feat('featManiPlain').usedGeneSlot()).toBe(1);
  });

  it('is the gene slot of a feat that is no gene, including -1', () => {
    expect(feat('featNoSlot').usedGeneSlot()).toBe(-1);
    expect(feat('featFree').usedGeneSlot()).toBe(1);
    expect(feat('featManiMold').geneDrop()).toBe('no');
    expect(feat('featManiMold').usedGeneSlot()).toBe(-1);
  });
});
