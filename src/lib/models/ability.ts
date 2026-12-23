import { all, GameVersion } from '../db';
import { Chara, pageCharas } from './chara';
import {
  Element,
  ElementRow,
  ElementSchema,
  canDropAsManiGene,
  type GeneDrop,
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

  parentAttribute(): Element | undefined {
    return this.element.parent();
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

  // CalcSlot leaves the gene_mani elements out of the slots of a Superimani's
  // gene and raises the slots to at least 1, so a row that only that gene
  // carries counts as 1 whatever its geneSlot.
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/DNA.cs#L559-L588
  usedGeneSlot(): number {
    return this.geneDrop() === 'maniOnly' ? 1 : this.row.geneSlot;
  }

  geneDrop(): GeneDrop {
    if (this.canDropAsActionGene()) return 'yes';
    return canDropAsManiGene(this.version, this.row) ? 'maniOnly' : 'no';
  }

  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/DNA.cs#L411-L421
  private canDropAsActionGene(): boolean {
    return (
      this.row.category === 'ability' &&
      this.row.geneSlot >= 0 &&
      this.row.aliasRef !== 'eleCat' &&
      !this.isPlayerOnlyAbility()
    );
  }

  // AddAction only takes abilities that the model chara has. NPCs neither use
  // an ability without abilityType in combat nor get it as a random ability,
  // so such an ability (ActQuickCraft, ActRide) is meant for the player.
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/GoalCombat.cs#L561
  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/CharaAbility.cs#L20
  private isPlayerOnlyAbility(): boolean {
    return this.row.group === 'ABILITY' && !this.row.abilityType;
  }

  // https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/DNA.cs#L411-L421
  geneCost(): number {
    return 8 + Math.floor(this.baseCost() / 10) * 2;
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
