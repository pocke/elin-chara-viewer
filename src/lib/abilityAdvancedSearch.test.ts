import { beforeAll, describe, expect, it } from 'vitest';
import {
  abilityFieldInfoList,
  abilityToRecord,
  ELEMENT_RAW_FIELD_PREFIX,
  selectedRawFields,
} from './abilityAdvancedSearch';
import {
  type AdvancedSearchState,
  createNewCondition,
} from './advancedSearchTypes';
import { evaluateAdvancedSearch } from './advancedSearchUtils';
import { type Ability } from './models/ability';
import { registerAbilityFixture } from './testing/abilityFixture';

const VERSION = 'test-ability-adv';

let abilities: Ability[];

beforeAll(() => {
  abilities = registerAbilityFixture(VERSION);
});

const byAlias = (alias: string) => {
  const found = abilities.find((a) => a.alias === alias);
  if (!found) throw new Error(`not found: ${alias}`);
  return found;
};

describe('abilityToRecord', () => {
  it('holds the values that the list shows, in the language', () => {
    expect(abilityToRecord(byAlias('SpMeteor'), 'en')).toMatchObject({
      name: 'Meteor',
      kind: 'Spell',
      attribute: 'Fire',
      parentAttribute: 'Magic',
      baseCost: 40,
      costType: 'MP',
      geneCost: 16,
      geneSlot: 2,
      geneDrop: 'true',
      detail: 'Drops a meteor',
    });
    expect(abilityToRecord(byAlias('SpMeteor'), 'ja')).toMatchObject({
      kind: '魔法',
      attribute: '火',
      parentAttribute: '魔力',
      costType: 'MP',
    });
  });

  it('leaves the attribute and the parent attribute out when there are none', () => {
    const record = abilityToRecord(byAlias('ActPlain'), 'en');
    expect(record.attribute).toBeNull();
    expect(record.parentAttribute).toBeNull();
    expect(record.costType).toBe('SP');
  });

  it('counts 1 as the gene slot of an ability only the mani gene carries', () => {
    expect(abilityToRecord(byAlias('ActMani'), 'en')).toMatchObject({
      geneDrop: 'Mani only',
      geneSlot: 1,
    });
  });

  it('holds every elements column under the raw prefix', () => {
    const record = abilityToRecord(byAlias('SpMeteor'), 'en');
    expect(record[`${ELEMENT_RAW_FIELD_PREFIX}alias`]).toBe('SpMeteor');
    expect(record[`${ELEMENT_RAW_FIELD_PREFIX}cost`]).toBe('40');
    expect(record[`${ELEMENT_RAW_FIELD_PREFIX}geneSlot`]).toBe(2);
    expect(record[`${ELEMENT_RAW_FIELD_PREFIX}group`]).toBe('SPELL');
    expect(`${ELEMENT_RAW_FIELD_PREFIX}__meta` in record).toBe(false);
  });

  it('works with evaluateAdvancedSearch', () => {
    const state = (
      field: string,
      operator: '>=' | 'equals',
      value: string | number
    ): AdvancedSearchState => ({
      enabled: true,
      logic: 'AND',
      conditions: [createNewCondition(field, operator, value)],
    });

    const meteor = abilityToRecord(byAlias('SpMeteor'), 'en');
    const ice = abilityToRecord(byAlias('SpIce'), 'en');
    expect(evaluateAdvancedSearch(meteor, state('geneCost', '>=', 16))).toBe(
      true
    );
    expect(evaluateAdvancedSearch(ice, state('geneCost', '>=', 16))).toBe(
      false
    );
    expect(
      evaluateAdvancedSearch(meteor, state('attribute', 'equals', 'Fire'))
    ).toBe(true);
    expect(
      evaluateAdvancedSearch(
        meteor,
        state(`${ELEMENT_RAW_FIELD_PREFIX}group`, 'equals', 'SPELL')
      )
    ).toBe(true);
  });
});

describe('abilityFieldInfoList', () => {
  const fields = () => abilityFieldInfoList('en', abilities);
  const field = (key: string) => {
    const found = fields().find((f) => f.key === key);
    if (!found) throw new Error(`no field: ${key}`);
    return found;
  };

  it('lists the displayed values as keyInfo fields', () => {
    const keyInfo = fields().filter((f) => f.category === 'keyInfo');
    expect(keyInfo.map((f) => [f.key, f.type])).toEqual([
      ['name', 'string'],
      ['kind', 'string'],
      ['attribute', 'string'],
      ['parentAttribute', 'string'],
      ['baseCost', 'number'],
      ['costType', 'string'],
      ['geneCost', 'number'],
      ['geneSlot', 'number'],
      ['geneDrop', 'string'],
      ['detail', 'string'],
    ]);
  });

  it('gives the select fields the options that the abilities have', () => {
    expect(
      field('kind')
        .options?.map((o) => o.key)
        .sort()
    ).toEqual(['Ability', 'Spell']);
    expect(
      field('attribute')
        .options?.map((o) => o.key)
        .sort()
    ).toEqual(['Cold', 'Fire']);
    expect(
      field('parentAttribute')
        .options?.map((o) => o.key)
        .sort()
    ).toEqual(['Magic', 'Will']);
    expect(field('costType').options?.map((o) => o.key)).toEqual(['MP', 'SP']);
    expect(
      field('geneDrop')
        .options?.map((o) => o.key)
        .sort()
    ).toEqual(['Mani only', 'false', 'true']);
    expect(field('name').options).toBeUndefined();
  });

  it('lists the elements columns as raw fields, numeric ones as number', () => {
    const raw = fields().filter((f) => f.category === 'raw');
    expect(raw.every((f) => f.key.startsWith(ELEMENT_RAW_FIELD_PREFIX))).toBe(
      true
    );
    expect(field(`${ELEMENT_RAW_FIELD_PREFIX}alias`).type).toBe('string');
    expect(field(`${ELEMENT_RAW_FIELD_PREFIX}cost`).type).toBe('string');
    expect(field(`${ELEMENT_RAW_FIELD_PREFIX}geneSlot`).type).toBe('number');
    expect(field(`${ELEMENT_RAW_FIELD_PREFIX}cooldown`).type).toBe('number');
    expect(raw.some((f) => f.key.endsWith('__meta'))).toBe(false);
    expect(raw.some((f) => f.key.endsWith('***'))).toBe(false);
  });
});

describe('selectedRawFields', () => {
  it('keeps only the elements columns, without the prefix, sorted', () => {
    expect(
      selectedRawFields(
        new Set([
          'name',
          `${ELEMENT_RAW_FIELD_PREFIX}tag`,
          `${ELEMENT_RAW_FIELD_PREFIX}cost`,
          `${ELEMENT_RAW_FIELD_PREFIX}nonexistent`,
        ])
      )
    ).toEqual(['cost', 'tag']);
  });

  it('ignores a field that is not a string', () => {
    expect(selectedRawFields(new Set<unknown>([1, null]))).toEqual([]);
  });
});
