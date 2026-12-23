import { type FieldOption } from './advancedSearchTypes';
import { resources, toLanguage } from './i18n-resources';
import { type Ability } from './models/ability';
import { type GeneDrop } from './models/element';
import { normalizeForSearch } from './searchUtils';

// The selected values are stable keys, not display names: the kind (spell /
// ability), the alias of the attribute or the parent attribute, and the gene
// state (yes / maniOnly / no).
export interface AbilityFilters {
  query: string;
  kinds: string[];
  attributes: string[];
  parents: string[];
  genes: string[];
}

export const emptyAbilityFilters: AbilityFilters = {
  query: '',
  kinds: [],
  attributes: [],
  parents: [],
  genes: [],
};

export interface AbilityFilterOptions {
  kinds: FieldOption[];
  attributes: FieldOption[];
  parents: FieldOption[];
  genes: FieldOption[];
}

const LIST_FIELDS = ['kinds', 'attributes', 'parents', 'genes'] as const;

const GENE_DROPS: GeneDrop[] = ['yes', 'maniOnly', 'no'];

const matchesSelection = (selected: string[], value: string | undefined) =>
  selected.length === 0 || (value !== undefined && selected.includes(value));

export function filterAbilities(
  abilities: Ability[],
  filters: AbilityFilters
): Ability[] {
  const query = normalizeForSearch(filters.query);
  return abilities.filter((ability) => {
    if (query) {
      const nameJa = normalizeForSearch(ability.name('ja'));
      const nameEn = normalizeForSearch(ability.name('en'));
      if (!nameJa.includes(query) && !nameEn.includes(query)) return false;
    }
    return (
      matchesSelection(filters.kinds, ability.kind()) &&
      matchesSelection(filters.attributes, ability.attribute()?.alias) &&
      matchesSelection(filters.parents, ability.parentAttribute()?.alias) &&
      matchesSelection(filters.genes, ability.geneDrop())
    );
  });
}

const sortByName = (options: FieldOption[]) =>
  options.sort((a, b) => a.displayName.localeCompare(b.displayName));

export function abilityFilterOptions(
  abilities: Ability[],
  language: string
): AbilityFilterOptions {
  const lang = toLanguage(language);
  const ja = resources.ja;
  const en = resources.en;

  const kinds = new Set(abilities.map((a) => a.kind()));
  const genes = new Set(abilities.map((a) => a.geneDrop()));
  const attributes = new Map<string, FieldOption>();
  const parents = new Map<string, FieldOption>();
  for (const ability of abilities) {
    for (const [map, element] of [
      [attributes, ability.attribute()],
      [parents, ability.parentAttribute()],
    ] as const) {
      if (!element || map.has(element.alias)) continue;
      map.set(element.alias, {
        key: element.alias,
        displayName: element.name(lang),
        nameJa: element.name('ja'),
        nameEn: element.name('en'),
      });
    }
  }

  return {
    kinds: (['spell', 'ability'] as const)
      .filter((kind) => kinds.has(kind))
      .map((kind) => ({
        key: kind,
        displayName: resources[lang].ability[kind],
        nameJa: ja.ability[kind],
        nameEn: en.ability[kind],
      })),
    attributes: sortByName([...attributes.values()]),
    parents: sortByName([...parents.values()]),
    genes: GENE_DROPS.filter((gene) => genes.has(gene)).map((gene) => ({
      key: gene,
      displayName: resources[lang].feat[gene],
      nameJa: ja.feat[gene],
      nameEn: en.feat[gene],
    })),
  };
}

const splitList = (value: string | null) =>
  value?.split(',').filter(Boolean) ?? [];

export function abilityFiltersToParams(
  filters: AbilityFilters,
  adv: string
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  for (const field of LIST_FIELDS) {
    if (filters[field].length > 0) params.set(field, filters[field].join(','));
  }
  if (adv) params.set('adv', adv);
  return params;
}

export function abilityFiltersFromParams(
  params: URLSearchParams
): AbilityFilters {
  return {
    query: params.get('q') ?? '',
    kinds: splitList(params.get('kinds')),
    attributes: splitList(params.get('attributes')),
    parents: splitList(params.get('parents')),
    genes: splitList(params.get('genes')),
  };
}
