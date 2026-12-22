'use client';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { Link as MuiLink, Box, Paper } from '@mui/material';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { GameVersion } from '@/lib/db';
import { formatWeight } from '@/lib/models/thing';
import { normalizeForSearch } from '@/lib/searchUtils';
import { useTranslation } from '@/lib/simple-i18n';
import { ThingListData } from '@/lib/thingPage';
import ThingSearchBar from './ThingSearchBar';

interface DataGridThingTableProps {
  data: ThingListData;
  version: GameVersion;
}

const queryOf = (params: URLSearchParams): string => params.get('q') || '';

const categoriesOf = (params: URLSearchParams): string[] =>
  params.get('cat')?.split(',').filter(Boolean) || [];

export default function DataGridThingTable({
  data,
  version,
}: DataGridThingTableProps) {
  const { t, language } = useTranslation();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(queryOf(searchParams));
  const [selectedCategories, setSelectedCategories] = useState(
    categoriesOf(searchParams)
  );

  // Follows the URL when it changes from outside, such as a link to this
  // page without a query.
  const [syncedParams, setSyncedParams] = useState(searchParams);
  if (syncedParams !== searchParams) {
    setSyncedParams(searchParams);
    setSearchQuery(queryOf(searchParams));
    setSelectedCategories(categoriesOf(searchParams));
  }

  const updateURL = useCallback(
    (query: string, categories: string[]) => {
      const urlSearchParams = new URLSearchParams();
      if (query) {
        urlSearchParams.set('q', query);
      }
      if (categories.length > 0) {
        urlSearchParams.set('cat', categories.join(','));
      }
      const base = `/${language}/${version}/things`;
      const newUrl = urlSearchParams.toString()
        ? `${base}?${urlSearchParams.toString()}`
        : base;
      // history.replaceState instead of router.replace to avoid a page reload
      window.history.replaceState(null, '', newUrl);
    },
    [language, version]
  );

  const handleSearchChange = useCallback(
    (query: string) => {
      setSearchQuery(query);
      updateURL(query, selectedCategories);
    },
    [selectedCategories, updateURL]
  );

  const handleCategoryChange = useCallback(
    (categories: string[]) => {
      setSelectedCategories(categories);
      updateURL(searchQuery, categories);
    },
    [searchQuery, updateURL]
  );

  const handleClearAllFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategories([]);
    updateURL('', []);
  }, [updateURL]);

  const categoryNames = useMemo(
    () =>
      new Map(data.categories.map((category) => [category.id, category.name])),
    [data.categories]
  );

  const rows = useMemo(() => {
    const normalizedQuery = normalizeForSearch(searchQuery);
    return data.rows.filter(
      (row) =>
        (!normalizedQuery || row.search.includes(normalizedQuery)) &&
        (selectedCategories.length === 0 ||
          row.categoryPath.some((id) => selectedCategories.includes(id)))
    );
  }, [data.rows, searchQuery, selectedCategories]);

  const showStats = rows.length > 0 && rows.every((row) => row.stats !== null);

  const columns: GridColDef<(typeof rows)[number]>[] = useMemo(() => {
    const base: GridColDef<(typeof rows)[number]>[] = [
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
    ];
    const stats: GridColDef<(typeof rows)[number]>[] = showStats
      ? [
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
        ]
      : [];
    const enchants: GridColDef<(typeof rows)[number]> = {
      field: 'enchants',
      headerName: t.thing.enchants,
      width: 300,
      flex: 1,
    };
    return [...base, ...stats, enchants];
  }, [t, language, version, showStats, categoryNames, data.statLabels]);

  return (
    <Box sx={{ width: '100%' }}>
      <ThingSearchBar
        searchQuery={searchQuery}
        selectedCategories={selectedCategories}
        categories={data.categories}
        onSearchChange={handleSearchChange}
        onCategoryChange={handleCategoryChange}
        onClearAllFilters={handleClearAllFilters}
      />
      <Paper elevation={1} sx={{ height: '70vh', width: '100%' }}>
        <DataGrid
          rows={rows}
          columns={columns}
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
