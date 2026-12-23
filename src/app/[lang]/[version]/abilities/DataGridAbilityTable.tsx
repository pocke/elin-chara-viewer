'use client';
import { DataGrid, GridColDef, GridRowsProp } from '@mui/x-data-grid';
import { Link as MuiLink, Paper, Box } from '@mui/material';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { useMemo } from 'react';
import { useTranslation } from '@/lib/simple-i18n';
import { useParams } from 'next/navigation';
import { Ability } from '@/lib/models/ability';
import { GameVersion } from '@/lib/db';
import {
  ELEMENT_NUMERIC_FIELDS,
  ELEMENT_RAW_FIELD_PREFIX,
} from '@/lib/abilityAdvancedSearch';

interface DataGridAbilityTableProps {
  abilities: Ability[];
  version: GameVersion;
  rawFields?: string[];
}

export default function DataGridAbilityTable({
  abilities,
  version,
  rawFields = [],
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
      parentAttribute: ability.parentAttribute()?.name(language) ?? '-',
      baseCost: ability.baseCost(),
      costType: ability.costType(),
      geneCost: ability.geneCost(),
      geneSlot: ability.usedGeneSlot(),
      geneDrop: t.feat[ability.geneDrop()],
      detail: ability.detail(language) || '-',
      ...Object.fromEntries(
        rawFields.map((field) => [
          `${ELEMENT_RAW_FIELD_PREFIX}${field}`,
          (ability.row as Record<string, unknown>)[field] ?? '',
        ])
      ),
    }));
  }, [abilities, language, t, rawFields]);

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
        field: 'parentAttribute',
        headerName: t.ability.parentAttribute,
        width: 140,
      },
      {
        field: 'baseCost',
        headerName: t.ability.baseCost,
        type: 'number',
        width: 170,
        renderCell: (params) =>
          params.value > 0
            ? `${params.value} ${params.row.costType === 'mp' ? 'MP' : 'SP'}`
            : '-',
      },
      {
        field: 'geneCost',
        headerName: t.ability.geneCost,
        type: 'number',
        width: 100,
      },
      {
        field: 'geneSlot',
        headerName: t.feat.geneSlot,
        type: 'number',
        width: 120,
        renderCell: (params) => (params.value === -1 ? '-' : params.value),
      },
      {
        field: 'geneDrop',
        headerName: t.ability.canDropAsGene,
        width: 130,
      },
      {
        field: 'detail',
        headerName: t.ability.detail,
        width: 400,
        flex: 1,
      },
      ...rawFields.map(
        (field): GridColDef => ({
          field: `${ELEMENT_RAW_FIELD_PREFIX}${field}`,
          headerName: `${ELEMENT_RAW_FIELD_PREFIX}${field}`,
          type: ELEMENT_NUMERIC_FIELDS.has(field) ? 'number' : undefined,
          width: 120,
        })
      ),
    ];
  }, [t, lang, version, rawFields]);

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
