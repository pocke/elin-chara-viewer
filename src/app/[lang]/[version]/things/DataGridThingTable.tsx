'use client';
import {
  DataGrid,
  GridColDef,
  GridColumnVisibilityModel,
} from '@mui/x-data-grid';
import {
  Link as MuiLink,
  Box,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { AdvancedSearchPanel } from '@/components/AdvancedSearch';
import {
  ThingTablesError,
  useThingTablesStatus,
} from '@/components/ThingTablesLoader';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AdvancedSearchState,
  extractSelectedFields,
  FieldOption,
} from '@/lib/advancedSearchTypes';
import { GameVersion } from '@/lib/db';
import { formatWeight } from '@/lib/models/thing';
import { useTranslation } from '@/lib/simple-i18n';
import {
  ThingListData,
  thingCategoryNames,
  thingExtraOf,
} from '@/lib/thingPage';
import {
  createThingMatcher,
  ENCHANT_COLUMN_PREFIX,
  enchantFieldKey,
  enchantValueOf,
  foodColumnKey,
  isExtraField,
  needsThingExtras,
  rawFieldKey,
  searchParamsOf,
  searchStateFromParams,
  ThingColumnPreset,
  thingColumnVisibility,
  thingFieldInfoList,
  ThingFilterFlag,
  thingFlagOptions,
  ThingGridRow,
  thingGridRow,
  ThingSearchState,
  thingSearchValidity,
} from '@/lib/thingSearch';
import ThingSearchBar from './ThingSearchBar';

interface DataGridThingTableProps {
  data: ThingListData;
  version: GameVersion;
  // The URL that the filters are written to, without the query. Defaults to
  // the list page.
  basePath?: string;
  // The column presets selected at first.
  defaultPresets?: ThingColumnPreset[];
}

const optionNames = (options: FieldOption[]): Map<string, string> =>
  new Map(options.map((option) => [option.key, option.displayName]));

export default function DataGridThingTable({
  data,
  version,
  basePath,
  defaultPresets = ['basic'],
}: DataGridThingTableProps) {
  const { t, language } = useTranslation();
  const searchParams = useSearchParams();

  const fields = useMemo(
    () => thingFieldInfoList(language, t, data),
    [language, t, data]
  );
  const validity = useMemo(
    () => thingSearchValidity(data, fields),
    [data, fields]
  );
  const flagOptions = useMemo(
    () => thingFlagOptions(language, data.hasPlacementData),
    [language, data.hasPlacementData]
  );

  const [state, setState] = useState<ThingSearchState>(() =>
    searchStateFromParams(searchParams, validity)
  );

  // The query this component last wrote with replaceState. A different
  // searchParams means the URL was changed from outside (the header link to
  // /things keeps this component mounted).
  const writtenQuery = useRef(searchParams.toString());

  useEffect(() => {
    if (searchParams.toString() === writtenQuery.current) return;
    writtenQuery.current = searchParams.toString();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Synchronizing with external URL state
    setState(searchStateFromParams(searchParams, validity));
  }, [searchParams, validity]);

  useEffect(() => {
    const query = searchParamsOf(state).toString();
    if (query === writtenQuery.current) return;
    writtenQuery.current = query;
    const base = basePath ?? `/${language}/${version}/things`;
    // history.replaceState instead of router.replace to avoid a page reload
    window.history.replaceState(null, '', query ? `${base}?${query}` : base);
  }, [state, basePath, language, version]);

  const handleSearchChange = (query: string) => setState({ ...state, query });
  const handleCategoryChange = (categories: string[]) =>
    setState({ ...state, categories });
  const handleEnchantChange = (enchants: string[]) =>
    setState({ ...state, enchants });
  const handleMaterialChange = (materials: string[]) =>
    setState({ ...state, materials });
  const handleFlagChange = (flags: ThingFilterFlag[]) =>
    setState({ ...state, flags });
  const handleAdvancedChange = (advanced: AdvancedSearchState) =>
    setState({ ...state, advanced });
  const handleClearAllFilters = () =>
    setState(searchStateFromParams(new URLSearchParams(), validity));

  const [presets, setPresets] = useState<ThingColumnPreset[]>(defaultPresets);
  // The differences from the visibility that the presets give, from the
  // column menu of the grid.
  const [manualVisibility, setManualVisibility] =
    useState<GridColumnVisibilityModel>({});

  const needsExtras =
    needsThingExtras(state, presets) ||
    Object.entries(manualVisibility).some(
      ([field, visible]) => visible && isExtraField(field)
    );
  const tablesStatus = useThingTablesStatus(version, needsExtras);

  const gridRows = useMemo(
    () =>
      data.rows.map((row) =>
        thingGridRow(
          row,
          tablesStatus === 'loaded'
            ? thingExtraOf(version, row.id, data.rawColumns)
            : undefined
        )
      ),
    [data.rows, data.rawColumns, version, tablesStatus]
  );

  const rows = useMemo(
    () => gridRows.filter(createThingMatcher(state)),
    [gridRows, state]
  );

  const categoryNames = useMemo(() => thingCategoryNames(data), [data]);
  const enchantNames = useMemo(
    () =>
      new Map([
        ...data.attributeNames.map(({ alias, name }) => [alias, name] as const),
        ...data.enchantOptions.map(
          (option) => [option.key, option.displayName] as const
        ),
      ]),
    [data.attributeNames, data.enchantOptions]
  );
  const slotNames = useMemo(
    () => optionNames(data.slotOptions),
    [data.slotOptions]
  );
  const skillNames = useMemo(
    () => optionNames(data.skillOptions),
    [data.skillOptions]
  );

  // Keyed by the text, so that typing a value does not rebuild the columns
  // and reset the widths the user dragged.
  const advancedFieldsKey = [...extractSelectedFields(state.advanced)]
    .sort()
    .join('\n');
  const advancedFields = useMemo(
    () => new Set(advancedFieldsKey ? advancedFieldsKey.split('\n') : []),
    [advancedFieldsKey]
  );

  const columns: GridColDef<ThingGridRow>[] = useMemo(() => {
    const valueOf = (field: string) => (_value: unknown, row: ThingGridRow) =>
      row.values[field] ?? null;
    const numberColumn = (
      field: string,
      headerName: string,
      width = 100
    ): GridColDef<ThingGridRow> => ({
      field,
      headerName,
      type: 'number',
      width,
      valueGetter: valueOf(field),
    });

    // The enchantments chosen in the filter, right after the name.
    const enchantColumns = state.enchants.map(
      (alias): GridColDef<ThingGridRow> => ({
        field: `${ENCHANT_COLUMN_PREFIX}${alias}`,
        headerName: enchantNames.get(alias) ?? alias,
        type: 'number',
        width: 100,
        valueGetter: (_value, row) => enchantValueOf(row, alias),
      })
    );
    // The enchantments only the advanced search uses.
    const advancedEnchantColumns = [...advancedFields]
      .filter(
        (field) =>
          field.startsWith(enchantFieldKey('')) &&
          !state.enchants.includes(field.slice(enchantFieldKey('').length))
      )
      .map((field) =>
        numberColumn(
          field,
          enchantNames.get(field.slice(enchantFieldKey('').length)) ?? field
        )
      );

    return [
      {
        field: 'name',
        headerName: t.common.name,
        width: 240,
        valueGetter: (_value, row) => row.sortName,
        renderCell: (params) => (
          <MuiLink
            component={Link}
            href={`/${language}/${version}/things/${encodeURIComponent(params.row.id)}`}
            underline="hover"
          >
            {params.row.name}
          </MuiLink>
        ),
      },
      ...enchantColumns,
      {
        field: 'category',
        headerName: t.thing.category,
        width: 160,
        valueGetter: (_value, row) =>
          categoryNames.get(row.categoryId) ?? row.categoryId,
      },
      {
        field: 'weight',
        headerName: t.thing.weight,
        type: 'number',
        width: 100,
        renderCell: ({ row }) =>
          row.weight === undefined ? '' : formatWeight(row.weight),
      },
      {
        field: 'materialName',
        headerName: t.thing.material,
        width: 140,
      },
      {
        field: 'value',
        headerName: t.thing.value,
        type: 'number',
        width: 110,
      },
      {
        field: 'level',
        headerName: t.common.level,
        type: 'number',
        width: 80,
      },
      {
        field: 'chance',
        headerName: t.thing.chance,
        type: 'number',
        width: 100,
      },
      // A boolean column would offer true and false in its filter.
      {
        field: 'hasRecipe',
        headerName: t.thing.craftingRecipe,
        type: 'singleSelect',
        width: 150,
        valueOptions: [
          { value: true, label: t.thing.hasRecipeYes },
          { value: false, label: t.thing.hasRecipeNo },
        ],
      },
      ...(data.hasPlacementData
        ? [
            {
              field: 'placement',
              headerName: t.common.initialPlacement,
              type: 'singleSelect' as const,
              width: 120,
              valueOptions: [
                { value: 'yes', label: t.thing.hasPlacementYes },
                { value: 'no', label: t.thing.hasPlacementNo },
              ],
              valueGetter: valueOf('placement'),
            },
          ]
        : []),
      {
        field: 'slot',
        headerName: t.thing.equipSlot,
        width: 120,
        valueGetter: (_value, row) => slotNames.get(row.slotKey ?? '') ?? null,
      },
      {
        field: 'skill',
        headerName: t.thing.equipSkill,
        width: 180,
        valueGetter: (_value, row) =>
          skillNames.get(row.skillKey ?? '') ?? null,
      },
      {
        field: 'dmg',
        headerName: data.statLabels.dmg,
        type: 'number',
        width: 100,
        valueGetter: valueOf('dmg'),
        renderCell: (params) => params.row.stats?.dmg,
      },
      numberColumn('hit', data.statLabels.hit, 80),
      numberColumn('dv', data.statLabels.dv, 80),
      numberColumn('pv', data.statLabels.pv, 80),
      numberColumn('penetration', data.statLabels.pen),
      numberColumn('nutrition', data.nutritionName || 'nutrition'),
      ...data.attributeNames.map(
        ({ alias, name }): GridColDef<ThingGridRow> => ({
          field: foodColumnKey(alias),
          headerName: name,
          type: 'number',
          width: 90,
          valueGetter: (_value, row) => row.attributes?.[alias] ?? null,
        })
      ),
      {
        field: 'enchants',
        headerName: t.thing.enchants,
        width: 300,
        minWidth: 300,
        flex: 1,
      },
      numberColumn('quality', t.thing.quality),
      numberColumn('hardness', t.thing.hardness),
      numberColumn('electricity', t.thing.electricity),
      ...advancedEnchantColumns,
      ...data.rawColumns.map(
        ({ name, numeric }): GridColDef<ThingGridRow> => ({
          field: rawFieldKey(name),
          headerName: rawFieldKey(name),
          type: numeric ? 'number' : undefined,
          width: 120,
          valueGetter: valueOf(rawFieldKey(name)),
        })
      ),
    ];
  }, [
    t,
    language,
    version,
    categoryNames,
    enchantNames,
    slotNames,
    skillNames,
    advancedFields,
    state.enchants,
    data.statLabels,
    data.nutritionName,
    data.attributeNames,
    data.rawColumns,
    data.hasPlacementData,
  ]);

  const baseVisibility = useMemo(
    () =>
      thingColumnVisibility(
        columns.map((column) => column.field),
        { presets, advancedFields }
      ),
    [columns, presets, advancedFields]
  );
  const visibilityModel = useMemo(
    () => ({ ...baseVisibility, ...manualVisibility }),
    [baseVisibility, manualVisibility]
  );

  const handleVisibilityChange = useCallback(
    (model: GridColumnVisibilityModel) => {
      const overrides: GridColumnVisibilityModel = {};
      for (const [field, visible] of Object.entries(model)) {
        if (baseVisibility[field] !== visible) {
          overrides[field] = visible;
        }
      }
      setManualVisibility(overrides);
    },
    [baseVisibility]
  );

  const handlePresetChange = useCallback(
    (_event: React.MouseEvent<HTMLElement>, next: ThingColumnPreset[]) => {
      setPresets(next);
      setManualVisibility({});
    },
    []
  );

  return (
    <Box sx={{ width: '100%' }}>
      <ThingSearchBar
        state={state}
        categories={data.categories}
        enchantOptions={data.enchantOptions}
        materialOptions={data.materialOptions}
        flagOptions={flagOptions}
        onSearchChange={handleSearchChange}
        onCategoryChange={handleCategoryChange}
        onEnchantChange={handleEnchantChange}
        onMaterialChange={handleMaterialChange}
        onFlagChange={handleFlagChange}
        onClearAllFilters={handleClearAllFilters}
      />
      <AdvancedSearchPanel
        state={state.advanced}
        fields={fields}
        onChange={handleAdvancedChange}
      />
      <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
        <span>{t.common.columnPreset}:</span>
        <ToggleButtonGroup
          value={presets}
          onChange={handlePresetChange}
          size="small"
        >
          <ToggleButton value="basic">{t.common.presetBasic}</ToggleButton>
          <ToggleButton value="equipment">
            {t.common.presetEquipment}
          </ToggleButton>
          <ToggleButton value="food">{t.common.presetFood}</ToggleButton>
          <ToggleButton value="raw">{t.common.presetRawData}</ToggleButton>
        </ToggleButtonGroup>
      </Box>
      {tablesStatus === 'failed' && <ThingTablesError />}
      <Paper elevation={1} sx={{ height: '70vh', width: '100%' }}>
        <DataGrid
          rows={rows}
          columns={columns}
          loading={tablesStatus === 'loading'}
          columnVisibilityModel={visibilityModel}
          onColumnVisibilityModelChange={handleVisibilityChange}
          initialState={{
            sorting: {
              sortModel: [{ field: 'name', sort: 'asc' }],
            },
          }}
          pageSizeOptions={[25, 50, 100]}
          disableRowSelectionOnClick
        />
      </Paper>
    </Box>
  );
}
