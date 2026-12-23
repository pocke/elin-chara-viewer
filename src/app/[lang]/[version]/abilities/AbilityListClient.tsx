'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import AdvancedSearchPanel from '@/components/AdvancedSearch/AdvancedSearchPanel';
import { useTranslation } from '@/lib/simple-i18n';
import { type Ability } from '@/lib/models/ability';
import { type GameVersion } from '@/lib/db';
import {
  abilityFilterOptions,
  abilityFiltersFromParams,
  abilityFiltersToParams,
  emptyAbilityFilters,
  filterAbilities,
  type AbilityFilters,
} from '@/lib/abilitySearch';
import {
  abilityFieldInfoList,
  abilityToRecord,
  selectedRawFields,
} from '@/lib/abilityAdvancedSearch';
import {
  type AdvancedSearchState,
  createEmptyAdvancedSearchState,
  extractSelectedFields,
} from '@/lib/advancedSearchTypes';
import {
  deserializeAdvancedSearch,
  evaluateAdvancedSearch,
  serializeAdvancedSearch,
} from '@/lib/advancedSearchUtils';
import AbilitySearchBar from './AbilitySearchBar';
import DataGridAbilityTable from './DataGridAbilityTable';

const advancedStateFromParams = (params: URLSearchParams) =>
  deserializeAdvancedSearch(params.get('adv') ?? '') ??
  createEmptyAdvancedSearchState();

interface AbilityListClientProps {
  abilities: Ability[];
  version: GameVersion;
}

export default function AbilityListClient({
  abilities,
  version,
}: AbilityListClientProps) {
  const { language } = useTranslation();
  const params = useParams();
  const lang = params.lang as string;
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<AbilityFilters>(() =>
    abilityFiltersFromParams(searchParams)
  );
  const [advancedSearchState, setAdvancedSearchState] =
    useState<AdvancedSearchState>(() => advancedStateFromParams(searchParams));

  // The query this component last wrote with replaceState. A different
  // searchParams means the URL was changed from outside (the header link to
  // /abilities keeps this component mounted).
  const writtenQuery = useRef(searchParams.toString());

  useEffect(() => {
    if (searchParams.toString() === writtenQuery.current) return;
    writtenQuery.current = searchParams.toString();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Synchronizing with external URL state
    setFilters(abilityFiltersFromParams(searchParams));
    setAdvancedSearchState(advancedStateFromParams(searchParams));
  }, [searchParams]);

  useEffect(() => {
    const serializedAdvanced =
      extractSelectedFields(advancedSearchState).size > 0
        ? serializeAdvancedSearch(advancedSearchState)
        : '';
    const query = abilityFiltersToParams(
      filters,
      serializedAdvanced
    ).toString();
    if (query === writtenQuery.current) return;
    writtenQuery.current = query;
    window.history.replaceState(
      null,
      '',
      `/${lang}/${version}/abilities${query ? `?${query}` : ''}`
    );
  }, [filters, advancedSearchState, lang, version]);

  const filterOptions = useMemo(
    () => abilityFilterOptions(abilities, language),
    [abilities, language]
  );
  const advancedSearchFields = useMemo(
    () => abilityFieldInfoList(language, abilities),
    [language, abilities]
  );

  const records = useMemo(
    () =>
      new Map(
        abilities.map((ability) => [
          ability,
          abilityToRecord(ability, language),
        ])
      ),
    [abilities, language]
  );

  const filteredAbilities = useMemo(() => {
    const matched = filterAbilities(abilities, filters);
    if (extractSelectedFields(advancedSearchState).size === 0) return matched;
    return matched.filter((ability) => {
      const record = records.get(ability);
      return record && evaluateAdvancedSearch(record, advancedSearchState);
    });
  }, [abilities, filters, advancedSearchState, records]);

  // A string key keeps the array, and so the table's columns, the same while
  // only the values of the conditions change.
  const rawFieldsKey = selectedRawFields(
    extractSelectedFields(advancedSearchState)
  ).join(',');
  const rawFields = useMemo(
    () => (rawFieldsKey ? rawFieldsKey.split(',') : []),
    [rawFieldsKey]
  );

  const handleClearAll = useCallback(() => {
    setFilters(emptyAbilityFilters);
    setAdvancedSearchState(createEmptyAdvancedSearchState());
  }, []);

  return (
    <>
      <AbilitySearchBar
        options={filterOptions}
        filters={filters}
        onFiltersChange={setFilters}
        onClearAll={handleClearAll}
      />
      <AdvancedSearchPanel
        state={advancedSearchState}
        fields={advancedSearchFields}
        onChange={setAdvancedSearchState}
      />
      <DataGridAbilityTable
        abilities={filteredAbilities}
        version={version}
        rawFields={rawFields}
      />
    </>
  );
}
