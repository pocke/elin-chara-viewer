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
import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AdvancedSearchState,
  extractSelectedFields,
} from '@/lib/advancedSearchTypes';
import { GameVersion } from '@/lib/db';
import { formatWeight } from '@/lib/models/thing';
import { useTranslation } from '@/lib/simple-i18n';
import { ThingFlag, ThingListData, thingExtraOf } from '@/lib/thingPage';
import {
  createThingMatcher,
  ENCHANT_COLUMN_PREFIX,
  enchantFieldKey,
  enchantValueOf,
  isExtraField,
  needsThingExtras,
  rawFieldKey,
  searchParamsOf,
  searchStateFromParams,
  ThingColumnPreset,
  thingColumnVisibility,
  thingFieldInfoList,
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
}

export default function DataGridThingTable({
  data,
  version,
  basePath,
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
  const flagOptions = useMemo(() => thingFlagOptions(language), [language]);

  const [state, setState] = useState(() =>
    searchStateFromParams(searchParams, validity)
  );
  const [appliedQuery, setAppliedQuery] = useState(searchParams.toString());

  // Follows the URL when it changes from outside, such as a link to this
  // page without a query. The URL that this component wrote itself is
  // skipped, because reading it back would give the conditions of the
  // advanced search new ids and remount their inputs.
  const [syncedParams, setSyncedParams] = useState(searchParams);
  if (syncedParams !== searchParams) {
    setSyncedParams(searchParams);
    if (searchParams.toString() !== appliedQuery) {
      setAppliedQuery(searchParams.toString());
      setState(searchStateFromParams(searchParams, validity));
    }
  }

  const update = useCallback(
    (next: ThingSearchState) => {
      setState(next);
      const query = searchParamsOf(next).toString();
      setAppliedQuery(query);
      const base = basePath ?? `/${language}/${version}/things`;
      // history.replaceState instead of router.replace to avoid a page reload
      window.history.replaceState(null, '', query ? `${base}?${query}` : base);
    },
    [language, version, basePath]
  );

  const handleSearchChange = (query: string) => update({ ...state, query });
  const handleCategoryChange = (categories: string[]) =>
    update({ ...state, categories });
  const handleEnchantChange = (enchants: string[]) =>
    update({ ...state, enchants });
  const handleMaterialChange = (materials: string[]) =>
    update({ ...state, materials });
  const handleFlagChange = (flags: ThingFlag[]) => update({ ...state, flags });
  const handleAdvancedChange = (advanced: AdvancedSearchState) =>
    update({ ...state, advanced });
  const handleClearAllFilters = () =>
    update(searchStateFromParams(new URLSearchParams(), validity));

  const [presets, setPresets] = useState<ThingColumnPreset[]>(['basic']);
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

  const categoryNames = useMemo(
    () =>
      new Map(data.categories.map((category) => [category.id, category.name])),
    [data.categories]
  );
  const enchantNames = useMemo(
    () =>
      new Map(
        data.enchantOptions.map((option) => [option.key, option.displayName])
      ),
    [data.enchantOptions]
  );

  const showStats = rows.length > 0 && rows.every((row) => row.stats !== null);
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
        renderCell: (params) => formatWeight(params.row.weight),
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
      {
        field: 'dmg',
        headerName: data.statLabels.dmg,
        type: 'number',
        width: 100,
        valueGetter: (_value, row) => row.stats?.dmgAverage ?? 0,
        renderCell: (params) => params.row.stats?.dmg,
      },
      {
        field: 'hit',
        headerName: data.statLabels.hit,
        type: 'number',
        width: 80,
        valueGetter: (_value, row) => row.stats?.hit ?? 0,
      },
      {
        field: 'dv',
        headerName: data.statLabels.dv,
        type: 'number',
        width: 80,
        valueGetter: (_value, row) => row.stats?.dv ?? 0,
      },
      {
        field: 'pv',
        headerName: data.statLabels.pv,
        type: 'number',
        width: 80,
        valueGetter: (_value, row) => row.stats?.pv ?? 0,
      },
      {
        field: 'enchants',
        headerName: t.thing.enchants,
        width: 300,
        minWidth: 300,
        flex: 1,
      },
      numberColumn('quality', t.thing.quality),
      numberColumn('penetration', data.statLabels.pen),
      numberColumn('nutrition', data.nutritionName || 'nutrition'),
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
    advancedFields,
    state.enchants,
    data.statLabels,
    data.nutritionName,
    data.rawColumns,
  ]);

  const baseVisibility = useMemo(
    () =>
      thingColumnVisibility(
        columns.map((column) => column.field),
        { presets, advancedFields, showStats }
      ),
    [columns, presets, advancedFields, showStats]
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
