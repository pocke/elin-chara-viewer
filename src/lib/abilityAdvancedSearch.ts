import { type FieldInfo, type FieldOption } from './advancedSearchTypes';
import { resources, toLanguage } from './i18n-resources';
import { type Ability } from './models/ability';
import { ElementSchema } from './models/element';
import { extractSchemaInfo } from './schemaInfo';

// Raw columns are prefixed so that they do not collide with the keyInfo
// fields (name, detail).
export const ELEMENT_RAW_FIELD_PREFIX = 'element.';

export const {
  fields: ELEMENT_RAW_FIELDS,
  numericFields: ELEMENT_NUMERIC_FIELDS,
} = extractSchemaInfo(ElementSchema);

type AbilityRecord = Record<string, string | number | null>;

export function abilityToRecord(
  ability: Ability,
  language: string
): AbilityRecord {
  const lang = toLanguage(language);
  const t = resources[lang];
  const row = ability.row as Record<string, unknown>;

  const record: AbilityRecord = {
    name: ability.name(lang),
    kind: t.ability[ability.kind()],
    attribute: ability.attribute()?.name(lang) ?? null,
    parentAttribute: ability.parentAttribute()?.name(lang) ?? null,
    baseCost: ability.baseCost(),
    costType: ability.costType() === 'mp' ? 'MP' : 'SP',
    geneCost: ability.geneCost(),
    geneSlot: ability.usedGeneSlot(),
    geneDrop: t.feat[ability.geneDrop()],
    detail: ability.detail(lang),
  };
  for (const field of ELEMENT_RAW_FIELDS) {
    record[`${ELEMENT_RAW_FIELD_PREFIX}${field}`] =
      (row[field] as string | number | undefined) ?? '';
  }
  return record;
}

const option = (ja: string, en: string, language: 'ja' | 'en'): FieldOption => {
  const displayName = language === 'ja' ? ja : en;
  return { key: displayName, displayName, nameJa: ja, nameEn: en };
};

// The options of a select field are the display names that abilityToRecord
// writes, so the value of a condition compares equal to the record's value.
function optionsOf(
  abilities: Ability[],
  language: 'ja' | 'en',
  pick: (ability: Ability, locale: 'ja' | 'en') => string | undefined
): FieldOption[] {
  const found = new Map<string, FieldOption>();
  for (const ability of abilities) {
    const ja = pick(ability, 'ja');
    const en = pick(ability, 'en');
    if (ja === undefined || en === undefined) continue;
    const entry = option(ja, en, language);
    if (!found.has(entry.key)) found.set(entry.key, entry);
  }
  return [...found.values()].sort((a, b) =>
    a.displayName.localeCompare(b.displayName)
  );
}

export function abilityFieldInfoList(
  language: string,
  abilities: Ability[]
): FieldInfo[] {
  const lang = toLanguage(language);
  const t = resources[lang];

  const keyInfo: Array<{
    key: string;
    displayName: string;
    type: 'number' | 'string';
    options?: FieldOption[];
  }> = [
    { key: 'name', displayName: t.common.name, type: 'string' },
    {
      key: 'kind',
      displayName: t.ability.kind,
      type: 'string',
      options: optionsOf(
        abilities,
        lang,
        (a, l) => resources[l].ability[a.kind()]
      ),
    },
    {
      key: 'attribute',
      displayName: t.ability.attribute,
      type: 'string',
      options: optionsOf(abilities, lang, (a, l) => a.attribute()?.name(l)),
    },
    {
      key: 'parentAttribute',
      displayName: t.ability.parentAttribute,
      type: 'string',
      options: optionsOf(abilities, lang, (a, l) =>
        a.parentAttribute()?.name(l)
      ),
    },
    { key: 'baseCost', displayName: t.ability.baseCost, type: 'number' },
    {
      key: 'costType',
      displayName: t.ability.costType,
      type: 'string',
      options: [option('MP', 'MP', lang), option('SP', 'SP', lang)],
    },
    { key: 'geneCost', displayName: t.ability.geneCost, type: 'number' },
    { key: 'geneSlot', displayName: t.feat.geneSlot, type: 'number' },
    {
      key: 'geneDrop',
      displayName: t.ability.canDropAsGene,
      type: 'string',
      options: optionsOf(
        abilities,
        lang,
        (a, l) => resources[l].feat[a.geneDrop()]
      ),
    },
    { key: 'detail', displayName: t.ability.detail, type: 'string' },
  ];

  return [
    ...keyInfo.map(
      ({ key, displayName, type, options }): FieldInfo => ({
        key,
        displayName,
        nameJa: key,
        nameEn: key,
        type,
        category: 'keyInfo',
        options,
      })
    ),
    ...ELEMENT_RAW_FIELDS.map((field): FieldInfo => {
      const key = `${ELEMENT_RAW_FIELD_PREFIX}${field}`;
      return {
        key,
        displayName: key,
        nameJa: key,
        nameEn: key,
        type: ELEMENT_NUMERIC_FIELDS.has(field) ? 'number' : 'string',
        category: 'raw',
      };
    }),
  ];
}

// A condition restored from a URL may name a field that does not exist or
// is not even a string.
export function selectedRawFields(selected: ReadonlySet<unknown>): string[] {
  return ELEMENT_RAW_FIELDS.filter((field) =>
    selected.has(`${ELEMENT_RAW_FIELD_PREFIX}${field}`)
  ).sort();
}
