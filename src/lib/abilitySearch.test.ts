import { beforeAll, describe, expect, it } from 'vitest';
import {
  abilityFilterOptions,
  abilityFiltersFromParams,
  abilityFiltersToParams,
  emptyAbilityFilters,
  filterAbilities,
  type AbilityFilters,
} from './abilitySearch';
import { type Ability } from './models/ability';
import { registerAbilityFixture } from './testing/abilityFixture';

const VERSION = 'test-ability-search';

let abilities: Ability[];

beforeAll(() => {
  abilities = registerAbilityFixture(VERSION);
});

const aliases = (filters: Partial<AbilityFilters>) =>
  filterAbilities(abilities, { ...emptyAbilityFilters, ...filters }).map(
    (ability) => ability.alias
  );

describe('filterAbilities', () => {
  it('returns every ability when nothing is selected', () => {
    expect(aliases({})).toEqual([
      'SpMeteor',
      'SpIce',
      'ActCharge',
      'ActRide',
      'ActMani',
      'ActPlain',
    ]);
  });

  it('matches the query against the Japanese and English names', () => {
    expect(aliases({ query: 'メテオ' })).toEqual(['SpMeteor']);
    expect(aliases({ query: 'ice' })).toEqual(['SpIce']);
  });

  it('keeps the abilities of any selected kind', () => {
    expect(aliases({ kinds: ['spell'] })).toEqual(['SpMeteor', 'SpIce']);
    expect(aliases({ kinds: ['spell', 'ability'] })).toHaveLength(6);
  });

  it('keeps the abilities of any selected attribute and drops those without one', () => {
    expect(aliases({ attributes: ['eleFire'] })).toEqual(['SpMeteor']);
    expect(aliases({ attributes: ['eleFire', 'eleCold'] })).toEqual([
      'SpMeteor',
      'SpIce',
    ]);
  });

  it('keeps the abilities of any selected parent attribute and drops those without one', () => {
    expect(aliases({ parents: ['WIL'] })).toEqual(['ActCharge', 'ActMani']);
    expect(aliases({ parents: ['WIL', 'MAG'] })).toEqual([
      'SpMeteor',
      'SpIce',
      'ActCharge',
      'ActMani',
    ]);
  });

  it('keeps the abilities of any selected gene state', () => {
    expect(aliases({ genes: ['maniOnly'] })).toEqual(['ActMani']);
    expect(aliases({ genes: ['no', 'maniOnly'] })).toEqual([
      'ActRide',
      'ActMani',
      'ActPlain',
    ]);
  });

  it('requires every field that has a selection', () => {
    expect(aliases({ kinds: ['spell'], attributes: ['eleCold'] })).toEqual([
      'SpIce',
    ]);
    expect(
      aliases({ kinds: ['ability'], parents: ['WIL'], genes: ['yes'] })
    ).toEqual(['ActCharge']);
    expect(aliases({ kinds: ['spell'], parents: ['WIL'] })).toEqual([]);
    expect(aliases({ query: 'ice', attributes: ['eleFire'] })).toEqual([]);
  });
});

describe('abilityFilterOptions', () => {
  it('lists only the values that the abilities have', () => {
    const options = abilityFilterOptions(abilities, 'en');
    expect(options.kinds.map((o) => o.key).sort()).toEqual([
      'ability',
      'spell',
    ]);
    expect(options.attributes.map((o) => o.key).sort()).toEqual([
      'eleCold',
      'eleFire',
    ]);
    expect(options.parents.map((o) => o.key).sort()).toEqual(['MAG', 'WIL']);
    expect(options.genes.map((o) => o.key).sort()).toEqual([
      'maniOnly',
      'no',
      'yes',
    ]);
  });

  it('skips a gene state that no ability has', () => {
    const withoutMani = abilities.filter((a) => a.alias !== 'ActMani');
    expect(
      abilityFilterOptions(withoutMani, 'en')
        .genes.map((o) => o.key)
        .sort()
    ).toEqual(['no', 'yes']);
  });

  it('carries the names in both languages and the one of the language', () => {
    const fire = abilityFilterOptions(abilities, 'ja').attributes.find(
      (o) => o.key === 'eleFire'
    );
    expect(fire).toEqual({
      key: 'eleFire',
      displayName: '火',
      nameJa: '火',
      nameEn: 'Fire',
    });

    const mani = abilityFilterOptions(abilities, 'en').genes.find(
      (o) => o.key === 'maniOnly'
    );
    expect(mani).toEqual({
      key: 'maniOnly',
      displayName: 'Mani only',
      nameJa: 'マニのみ',
      nameEn: 'Mani only',
    });

    const spell = abilityFilterOptions(abilities, 'ja').kinds.find(
      (o) => o.key === 'spell'
    );
    expect(spell?.displayName).toBe('魔法');
  });
});

describe('abilityFiltersToParams / abilityFiltersFromParams', () => {
  it('writes nothing for empty filters', () => {
    expect(abilityFiltersToParams(emptyAbilityFilters, '').toString()).toBe('');
  });

  it('round-trips the filters through the stable keys', () => {
    const filters: AbilityFilters = {
      query: 'メテオ',
      kinds: ['spell'],
      attributes: ['eleFire', 'eleCold'],
      parents: ['MAG'],
      genes: ['yes', 'maniOnly'],
    };
    const params = abilityFiltersToParams(filters, 'abc');
    expect(params.get('q')).toBe('メテオ');
    expect(params.get('kinds')).toBe('spell');
    expect(params.get('attributes')).toBe('eleFire,eleCold');
    expect(params.get('parents')).toBe('MAG');
    expect(params.get('genes')).toBe('yes,maniOnly');
    expect(params.get('adv')).toBe('abc');

    expect(
      abilityFiltersFromParams(new URLSearchParams(params.toString()))
    ).toEqual(filters);
  });

  it('reads missing parameters as empty', () => {
    expect(abilityFiltersFromParams(new URLSearchParams('kinds='))).toEqual(
      emptyAbilityFilters
    );
  });
});
