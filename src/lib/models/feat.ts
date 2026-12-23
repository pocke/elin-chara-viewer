import {
  canDropAsManiGene,
  Element,
  ElementRow,
  ElementSchema,
  type GeneDrop,
} from './element';
import { all, GameVersion } from '../db';

export type FeatRow = ElementRow;

export class Feat {
  private element: Element;
  readonly row: FeatRow;

  constructor(
    public version: GameVersion,
    row: FeatRow
  ) {
    this.row = row;
    this.element = new Element(version, row);
  }

  get id() {
    return this.element.id;
  }

  get alias() {
    return this.element.alias;
  }

  name(locale: string) {
    return this.element.name(locale);
  }

  textExtra(locale: string) {
    return this.element.textExtra(locale);
  }

  // CalcSlot leaves the gene_mani elements out of the slots of a Superimani's
  // gene and raises the slots to at least 1, so a row that only that gene
  // carries counts as 1 whatever its geneSlot.
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/DNA.cs#L559-L588
  usedGeneSlot(): number {
    return this.geneDrop() === 'maniOnly' ? 1 : this.row.geneSlot;
  }

  getMax(): number {
    return this.row.max;
  }

  costs(): number[] {
    if (!this.row.cost) return [];
    return this.row.cost.split(',').map((c) => parseInt(c.trim(), 10));
  }

  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/DNA.cs#L447-L464
  geneCost(): number {
    const costs = this.costs();
    if (costs.length === 0) return 0;
    return costs[0] * 5;
  }

  geneDrop(): GeneDrop {
    if (this.canDropAsFeatGene()) return 'yes';
    return canDropAsManiGene(this.version, this.row) ? 'maniOnly' : 'no';
  }

  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/ElementContainer.cs#L646-L649
  private canDropAsFeatGene(): boolean {
    const costs = this.costs();
    return costs.length > 0 && costs[0] > 0 && this.row.geneSlot >= 0;
  }
}

/**
 * Returns all visible feats (excluding hidden ones).
 */
export function allFeats(version: GameVersion): Feat[] {
  const elements = all(version, 'elements', ElementSchema);
  return elements
    .filter((row) => {
      const element = new Element(version, row);
      if (!element.isFeat()) return false;
      return !element.tags().includes('hidden');
    })
    .map((row) => new Feat(version, row));
}
