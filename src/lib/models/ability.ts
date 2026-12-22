import { all, GameVersion } from '../db';
import { Chara, pageCharas } from './chara';
import {
  Element,
  ElementRow,
  ElementSchema,
  elementByAlias,
  elementByAliasIgnoreCase,
} from './element';

// The part of Chara#abilities() that tells which element row an ability is.
export interface CharaAbilityRef {
  name: string;
  element: string | null;
}

export const abilityToSearchKey = (ability: {
  name: string;
  element: string | null;
  party: boolean;
}) => {
  return `${ability.name}:${ability.element ?? ''}:${ability.party}`;
};

// Rows such as ball_ and bolt_ are the templates that the rows of each
// attribute (ball_Fire) are made from.
const isBaseAbilityAlias = (alias: string) => alias.endsWith('_');

/**
 * Finds the element row that a chara ability points to, or undefined when no
 * row has it or it only reaches a base row such as ball_.
 */
export function resolveAbility(
  version: GameVersion,
  ability: CharaAbilityRef
): Element | undefined {
  const alias = ability.element
    ? ability.name + ability.element.replace(/^ele/, '')
    : ability.name;
  const found = elementByAliasIgnoreCase(version, alias);
  return found && !isBaseAbilityAlias(found.alias) ? found : undefined;
}

/**
 * The name a chara shows for its ability, which is composed from the base row
 * (ball_) and the attribute (eleFire).
 */
export function abilityDisplayName(
  version: GameVersion,
  ability: CharaAbilityRef,
  locale: string
): string {
  const base = elementByAlias(version, ability.name);
  if (!base) return ability.name;
  const attribute = ability.element
    ? (elementByAlias(version, ability.element) ?? null)
    : null;
  return base.abilityName(attribute, locale);
}

export class Ability {
  private element: Element;

  constructor(
    public version: GameVersion,
    public row: ElementRow
  ) {
    this.element = new Element(version, row);
  }

  get id() {
    return this.row.id;
  }

  get alias() {
    return this.row.alias;
  }

  kind(): 'spell' | 'ability' {
    return this.row.group === 'SPELL' ? 'spell' : 'ability';
  }

  attribute(): Element | undefined {
    const ref = this.row.aliasRef;
    if (!ref?.startsWith('ele')) return undefined;
    return elementByAlias(this.version, ref);
  }

  name(locale: string): string {
    const attribute = this.attribute();
    const underscore = this.alias.lastIndexOf('_');
    if (attribute && underscore >= 0 && underscore < this.alias.length - 1) {
      const base = elementByAlias(
        this.version,
        this.alias.substring(0, underscore + 1)
      );
      if (base) return base.abilityName(attribute, locale);
    }
    return this.element.name(locale);
  }

  detail(locale: string): string {
    return this.element.detail(locale) ?? '';
  }

  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/ELEMENT.cs#L1092-L1131
  costType(): 'mp' | 'sp' {
    return this.kind() === 'spell' ? 'mp' : 'sp';
  }

  baseCost(): number {
    return parseInt(this.row.cost?.split(',')[0] ?? '', 10) || 0;
  }

  canDropAsGene(): boolean {
    return this.canDropAsActionGene() || this.canDropAsManiGene();
  }

  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/DNA.cs#L411-L421
  private canDropAsActionGene(): boolean {
    return (
      this.row.category === 'ability' &&
      this.row.geneSlot >= 0 &&
      this.row.aliasRef !== 'eleCat'
    );
  }

  // row.LV is not checked: the game compares it with the level of each gene,
  // so it limits only which genes can carry the ability.
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/DNA.cs#L361-L381
  private canDropAsManiGene(): boolean {
    const ref = this.row.aliasRef;
    if (!this.element.tags().includes('gene_mani') || ref === 'mold') {
      return false;
    }
    if (
      this.row.category !== 'ability' ||
      !ref ||
      Number(this.row.id) <= 10000
    ) {
      return true;
    }
    const attribute = elementByAlias(this.version, ref);
    return attribute?.tags().includes(this.alias.split('_')[0]) ?? false;
  }

  geneCost(): number | null {
    if (this.canDropAsActionGene()) {
      return 8 + Math.floor(this.baseCost() / 10) * 2;
    }
    if (this.canDropAsManiGene()) return this.baseCost();
    return null;
  }
}

export interface AbilityUsage {
  // A chara is listed once per list even when it has the ability several times.
  normal: Chara[];
  party: Chara[];
  refs: CharaAbilityRef[];
}

export interface AbilityIndex {
  rows: ElementRow[];
  // Keyed by the alias of the row. Rows no chara uses have no entry.
  usages: Map<string, AbilityUsage>;
}

export function abilityIndex(version: GameVersion): AbilityIndex {
  const usages = new Map<string, AbilityUsage>();

  for (const chara of pageCharas(version)) {
    for (const ability of chara.abilities()) {
      const resolved = resolveAbility(version, ability);
      if (!resolved) continue;

      let usage = usages.get(resolved.alias);
      if (!usage) {
        usage = { normal: [], party: [], refs: [] };
        usages.set(resolved.alias, usage);
      }

      const charas = ability.party ? usage.party : usage.normal;
      if (!charas.some((c) => c.id === chara.id)) {
        charas.push(chara);
      }
      if (
        !usage.refs.some(
          (ref) => ref.name === ability.name && ref.element === ability.element
        )
      ) {
        usage.refs.push({ name: ability.name, element: ability.element });
      }
    }
  }

  const rows = all(version, 'elements', ElementSchema).filter(
    (row) =>
      !isBaseAbilityAlias(row.alias) &&
      (row.category === 'ability' || usages.has(row.alias))
  );

  return { rows, usages };
}
