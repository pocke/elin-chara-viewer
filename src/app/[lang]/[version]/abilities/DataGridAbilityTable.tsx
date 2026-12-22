'use client';
import { DataGrid, GridColDef, GridRowsProp } from '@mui/x-data-grid';
import { Link as MuiLink, Paper, Box } from '@mui/material';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { useMemo } from 'react';
import { useTranslation } from '@/lib/simple-i18n';
import { useParams } from 'next/navigation';
import { Ability } from '@/lib/models/ability';
import { GameVersion } from '@/lib/db';

interface DataGridAbilityTableProps {
  abilities: Ability[];
  version: GameVersion;
}

export default function DataGridAbilityTable({
  abilities,
  version,
}: DataGridAbilityTableProps) {
  const { t, language } = useTranslation();
  const params = useParams();
  const lang = params.lang as string;

  const rows: GridRowsProp = useMemo(() => {
    return abilities.map((ability) => ({
      id: ability.alias,
      alias: ability.alias,
      name: ability.name(language),
      kind: ability.kind() === 'spell' ? t.ability.spell : t.ability.ability,
      attribute: ability.attribute()?.name(language) ?? '-',
      baseCost:
        ability.baseCost() > 0
          ? `${ability.baseCost()} ${ability.costType() === 'mp' ? 'MP' : 'SP'}`
          : '-',
      geneCost: ability.canDropAsGene() ? ability.geneCost() : null,
      canDropAsGene: ability.canDropAsGene(),
      baseCostForSort: ability.baseCost(),
      detail: ability.detail(language) || '-',
    }));
  }, [abilities, language, t]);

  const columns: GridColDef[] = useMemo(() => {
    return [
      {
        field: 'name',
        headerName: t.common.name,
        width: 250,
        renderCell: (params) => (
          <MuiLink
            component={Link}
            href={`/${lang}/${version}/abilities/${params.row.alias}`}
            underline="hover"
          >
            {params.value}
          </MuiLink>
        ),
      },
      {
        field: 'kind',
        headerName: t.ability.kind,
        width: 140,
      },
      {
        field: 'attribute',
        headerName: t.ability.attribute,
        width: 140,
      },
      {
        field: 'baseCost',
        headerName: t.ability.baseCost,
        width: 170,
        sortComparator: (_v1, _v2, a, b) =>
          a.api.getRow(a.id).baseCostForSort -
          b.api.getRow(b.id).baseCostForSort,
      },
      {
        field: 'geneCost',
        headerName: t.ability.geneCost,
        type: 'number',
        width: 100,
        renderCell: (params) => (params.value === null ? '-' : params.value),
      },
      {
        field: 'canDropAsGene',
        headerName: t.ability.canDropAsGene,
        type: 'boolean',
        width: 120,
        renderCell: (params) => (params.value ? t.feat.yes : t.feat.no),
      },
      {
        field: 'detail',
        headerName: t.ability.detail,
        width: 400,
        flex: 1,
      },
    ];
  }, [t, lang, version]);

  return (
    <Box sx={{ width: '100%' }}>
      <Paper elevation={1} sx={{ height: '70vh', width: '100%' }}>
        <DataGrid
          rows={rows}
          columns={columns}
          initialState={{
            filter: {
              filterModel: {
                items: [],
                quickFilterExcludeHiddenColumns: true,
              },
            },
          }}
          pageSizeOptions={[25, 50, 100]}
          disableRowSelectionOnClick
        />
      </Paper>
    </Box>
  );
}
