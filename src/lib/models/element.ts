import { z } from 'zod';
import { all, featModifierFor, GameVersion, onVersionForgotten } from '../db';

export const ElementSchema = z.object({
  __meta: z.object({
    defaultSortKey: z.number(),
  }),
  id: z.string(),
  alias: z.string(),
  name_JP: z.string(),
  name: z.string(),
  altname_JP: z.string().optional(),
  altname: z.string().optional(),
  aliasParent: z.string().optional(),
  aliasRef: z.string().optional(),
  aliasMtp: z.string().optional(),
  parentFactor: z.coerce.number(),
  lvFactor: z.coerce.number(),
  encFactor: z.coerce.number(),
  encSlot: z.string().optional(),
  mtp: z.coerce.number(),
  LV: z.coerce.number(),
  chance: z.coerce.number(),
  value: z.coerce.number(),
  cost: z.string().optional(),
  // Added with EA 23.46; the builds restored from before it have no such
  // column. -1 is what the game itself writes for a feat that cannot become a
  // gene, which is what those builds mean.
  geneSlot: z.coerce.number().default(-1),
  sort: z.coerce.number(),
  target: z.string().optional(),
  proc: z.string().optional(),
  type: z.string().optional(),
  group: z.string().optional(),
  category: z.string().optional(),
  categorySub: z.string().optional(),
  abilityType: z.string().optional(),
  tag: z.string().optional(),
  thing: z.string().optional(),
  eleP: z.coerce.number(),
  cooldown: z.coerce.number(),
  charge: z.coerce.number(),
  radius: z.coerce.number(),
  max: z.coerce.number(),
  req: z.string().optional(),
  idTrainer: z.string().optional(),
  partySkill: z.coerce.number(),
  tagTrainer: z.string().optional(),
  levelBonus_JP: z.string().optional(),
  levelBonus: z.string().optional(),
  foodEffect: z.string().optional(),
  '***': z.string().optional(),
  langAct: z.string().optional(),
  detail_JP: z.string().optional(),
  detail: z.string().optional(),
  textPhase_JP: z.string().optional(),
  textPhase: z.string().optional(),
  textExtra_JP: z.string().optional(),
  textExtra: z.string().optional(),
  textInc_JP: z.string().optional(),
  textInc: z.string().optional(),
  textDec_JP: z.string().optional(),
  textDec: z.string().optional(),
  textAlt_JP: z.string().optional(),
  textAlt: z.string().optional(),
  adjective_JP: z.string().optional(),
  adjective: z.string().optional(),
});

export type ElementRow = z.infer<typeof ElementSchema>;

export type ElementAttacks =
  | 'eleFire'
  | 'eleCold'
  | 'eleLightning'
  | 'eleDarkness'
  | 'eleMind'
  | 'elePoison'
  | 'eleNether'
  | 'eleSound'
  | 'eleNerve'
  | 'eleHoly'
  | 'eleChaos'
  | 'eleMagic'
  | 'eleEther'
  | 'eleAcid'
  | 'eleCut'
  | 'eleImpact'
  | 'eleVoid'
  | 'eleCat';

// Cache: version -> alias -> Element
const _elementsMap: Map<GameVersion, Map<string, Element>> = new Map();
// Cache: version -> lowercased alias -> Element
const _elementsLowerAliasMap: Map<
  GameVersion,
  Map<string, Element>
> = new Map();
// Cache: version -> id -> Element
const _elementsIdMap: Map<GameVersion, Map<string, Element>> = new Map();

onVersionForgotten((version) => {
  _elementsMap.delete(version);
  _elementsLowerAliasMap.delete(version);
  _elementsIdMap.delete(version);
});

function getElementsMap(version: GameVersion): Map<string, Element> {
  if (!_elementsMap.has(version)) {
    const elements = all(version, 'elements', ElementSchema);
    _elementsMap.set(
      version,
      new Map(
        elements.map((element) => [
          element.alias,
          new Element(version, element),
        ])
      )
    );
  }
  return _elementsMap.get(version)!;
}

function getElementsLowerAliasMap(version: GameVersion): Map<string, Element> {
  if (!_elementsLowerAliasMap.has(version)) {
    const map = new Map<string, Element>();
    // Later rows overwrite earlier ones, as fuzzyAlias does in the game.
    for (const element of getElementsMap(version).values()) {
      map.set(element.alias.toLowerCase(), element);
    }
    _elementsLowerAliasMap.set(version, map);
  }
  return _elementsLowerAliasMap.get(version)!;
}

function getElementsIdMap(version: GameVersion): Map<string, Element> {
  if (!_elementsIdMap.has(version)) {
    const elements = all(version, 'elements', ElementSchema);
    _elementsIdMap.set(
      version,
      new Map(
        elements.map((element) => [element.id, new Element(version, element)])
      )
    );
  }
  return _elementsIdMap.get(version)!;
}

// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/72332a1390e68a8de62bca4acbd6ebbaab92257b/Elin/Chara.cs#L2041-L2086
const oppositeElementTable: Record<string, string> = {
  eleFire: 'eleCold',
  eleLightning: 'eleDarkness',
  eleNether: 'eleHoly',
  eleEther: 'eleImpact',
  eleMagic: 'eleVoid',
};
for (const [key, value] of Object.entries(oppositeElementTable)) {
  oppositeElementTable[value] = key;
}

export function elementByAlias(
  version: GameVersion,
  alias: string
): Element | undefined {
  return getElementsMap(version).get(alias);
}

// When the exact alias is missing, the game looks an actCombat entry such as
// missile_poison up again in fuzzyAlias, which ignores letter case.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/CharaAbility.cs#L93-L98
export function elementByAliasIgnoreCase(
  version: GameVersion,
  alias: string
): Element | undefined {
  return (
    elementByAlias(version, alias) ??
    getElementsLowerAliasMap(version).get(alias.toLowerCase())
  );
}

export function elementById(
  version: GameVersion,
  id: string
): Element | undefined {
  return getElementsIdMap(version).get(id);
}

export function resistanceElements(version: GameVersion): Element[] {
  const resistanceAliases = [
    'resFire',
    'resCold',
    'resLightning',
    'resDarkness',
    'resMind',
    'resPoison',
    'resNether',
    'resSound',
    'resNerve',
    'resChaos',
    'resHoly',
    'resMagic',
    'resEther',
    'resAcid',
    'resCut',
    'resImpact',
    'resCat',
  ];

  return resistanceAliases.flatMap((alias) => {
    const element = elementByAlias(version, alias);
    // resCat was added with EA 23.323, so archived builds before it lack it.
    if (!element && alias === 'resCat') return [];
    if (!element) throw new Error(`Element not found: ${alias}`);
    return [element];
  });
}

/**
 * Get primary attribute elements (type=AttbMain and tag contains 'primary')
 */
export function primaryAttributes(version: GameVersion): Element[] {
  return all(version, 'elements', ElementSchema)
    .filter(
      (row) =>
        row.type === 'AttbMain' && row.tag?.split(',').includes('primary')
    )
    .map((row) => new Element(version, row));
}

export function attackElements(version: GameVersion): Element[] {
  return all(version, 'elements', ElementSchema)
    .filter((row) => row.alias.startsWith('ele'))
    .filter((row) => row.chance > 0)
    .map((row) => new Element(version, row));
}

// Unlike attackElements(), this includes elements with chance 0 such as eleCat,
// which no random spell uses but which has a resistance.
export function attackElementsWithResistance(version: GameVersion): Element[] {
  return resistanceElements(version).flatMap(
    (resistance) => resistance.parent() ?? []
  );
}

/**
 * Get all skill elements (category === 'skill' and tag does not contain 'unused')
 */
export function skillElements(version: GameVersion): Element[] {
  return all(version, 'elements', ElementSchema)
    .map((row) => new Element(version, row))
    .filter(
      (element) =>
        element.row.category === 'skill' && !element.tags().includes('unused')
    );
}

export class Element {
  constructor(
    public version: GameVersion,
    public row: ElementRow
  ) {}

  get id() {
    return this.row.id;
  }

  get alias() {
    return this.row.alias;
  }

  get defaultSortKey() {
    return this.row.__meta.defaultSortKey;
  }

  get elementPower() {
    return this.row.eleP ?? 100;
  }

  /**
   * Get the parent element by aliasParent
   */
  parent(): Element | undefined {
    if (!this.row.aliasParent) return undefined;
    return elementByAlias(this.version, this.row.aliasParent);
  }

  name(locale: string) {
    return locale === 'ja' ? this.row.name_JP : this.row.name;
  }

  altName(n: number, locale: string) {
    const names = (
      locale === 'ja' ? this.row.altname_JP : this.row.altname
    )?.split(',');
    if (!names) throw new Error('No alt names found');

    if (n < 0) {
      return locale === 'ja' ? this.row.name_JP : this.row.name;
    }
    return names[n - 2];
  }

  abilityName(element: Element | null, locale: string) {
    if (element) {
      const elmName = element.altName(2, locale);
      return locale === 'ja'
        ? `${elmName}の${this.row.name_JP}`
        : `${elmName} ${this.row.name}`;
    } else {
      return locale === 'ja' ? this.row.name_JP : this.row.name;
    }
  }

  detail(locale: string) {
    return locale === 'ja' ? this.row.detail_JP : this.row.detail;
  }

  textPhase(locale: string) {
    return locale === 'ja' ? this.row.textPhase_JP : this.row.textPhase;
  }

  textExtra(locale: string) {
    return locale === 'ja' ? this.row.textExtra_JP : this.row.textExtra;
  }

  isFeat() {
    return this.row.type === 'Feat' && this.row.categorySub !== 'god';
  }

  getColor() {
    const elementColors: Record<string, string> = {
      eleFire: '#ff4500',
      eleCold: '#0000ff',
      eleLightning: '#ffff00',
      eleDarkness: '#000000',
      eleMind: '#ff69b4',
      elePoison: '#00ff00',
      eleNether: '#191970',
      eleSound: '#f0e68c',
      eleNerve: '#808000',
      eleHoly: '#bbbbff',
      eleChaos: '#ff00ff',
      eleMagic: '#0000cd',
      eleEther: '#00bfff',
      eleAcid: '#2e8b57',
      eleCut: '#ff0000',
      eleImpact: '#666666',
      eleVoid: '#666666',
      eleCat: '#a0522d',

      resFire: '#ff4500',
      resCold: '#0000ff',
      resLightning: '#ffff00',
      resDarkness: '#000000',
      resMind: '#ff69b4',
      resPoison: '#00ff00',
      resNether: '#191970',
      resSound: '#f0e68c',
      resNerve: '#808000',
      resHoly: '#bbbbff',
      resChaos: '#ff00ff',
      resMagic: '#0000cd',
      resEther: '#00bfff',
      resAcid: '#2e8b57',
      resCut: '#ff0000',
      resImpact: '#666666',
      resCat: '#a0522d',
    };

    return elementColors[this.row.alias] || '#666666';
  }

  tags() {
    return this.row.tag?.split(',') ?? [];
  }

  subElements() {
    const modifiers = featModifierFor(this.version)[this.row.id];
    const result = [];

    if (modifiers) {
      result.push(
        // An archived version's featModifier may come from a nearby decompiled
        // build (its own file records which), so a child element it names is
        // not guaranteed to exist in this version.
        ...Object.entries(modifiers).flatMap(([childId, coefficient]) => {
          const childElement = elementById(this.version, childId);
          return childElement ? [{ element: childElement, coefficient }] : [];
        })
      );
    }

    // If this element's alias starts with 'ele', add aliasRef element and its opposite
    if (this.row.alias.startsWith('ele')) {
      if (this.row.aliasRef) {
        const refElement = elementByAlias(this.version, this.row.aliasRef);
        if (refElement) {
          result.push({
            element: refElement,
            coefficient: 20,
          });
        }
      }

      // Add opposite element
      const oppositeAlias = oppositeElementTable[this.row.alias];
      if (oppositeAlias) {
        const oppositeElement = elementByAlias(this.version, oppositeAlias);
        if (oppositeElement && oppositeElement.row.aliasRef) {
          const oppositeRefElement = elementByAlias(
            this.version,
            oppositeElement.row.aliasRef
          );
          if (oppositeRefElement) {
            result.push({
              element: oppositeRefElement,
              coefficient: -10,
            });
          }
        }
      }
    }

    return result;
  }
}

// 主能力alias
export const PRIMARY_ATTRIBUTE_ALIASES = [
  'STR',
  'END',
  'DEX',
  'PER',
  'LER',
  'WIL',
  'MAG',
  'CHA',
] as const;

export type PrimaryAttributeAlias = (typeof PRIMARY_ATTRIBUTE_ALIASES)[number];

// ステータスalias
export const STATS_ALIASES = [
  'life',
  'mana',
  'vigor',
  'SPD',
  'DV',
  'PV',
  'PDR',
  'EDR',
  'evasionPerfect',
] as const;

export type StatsAlias = (typeof STATS_ALIASES)[number];

// 'yes': the row becomes a gene through DNA.AddFeat / DNA.AddAction.
// 'maniOnly': only the gene_mani gene of a Superimani carries it.
// 'no': neither.
export type GeneDrop = 'yes' | 'maniOnly' | 'no';

// row.LV is not checked: the game compares it with the level of each gene,
// so it limits only which genes can carry the element.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/5c3fa636390a702e90851829f74757bdf7642ebc/Elin/DNA.cs#L361-L387
export function canDropAsManiGene(
  version: GameVersion,
  row: ElementRow
): boolean {
  const element = new Element(version, row);
  const ref = row.aliasRef;
  if (!element.tags().includes('gene_mani') || ref === 'mold') {
    return false;
  }
  if (row.category !== 'ability' || !ref || Number(row.id) <= 10000) {
    return true;
  }
  const attribute = elementByAlias(version, ref);
  return attribute?.tags().includes(row.alias.split('_')[0]) ?? false;
}
