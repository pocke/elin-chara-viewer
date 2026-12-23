'use client';
import { Box, Chip, Paper, TextField, Typography } from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { useTranslation } from '@/lib/simple-i18n';
import OptionAutocomplete from '@/components/OptionAutocomplete';
import {
  type AbilityFilterOptions,
  type AbilityFilters,
} from '@/lib/abilitySearch';

interface AbilitySearchBarProps {
  options: AbilityFilterOptions;
  filters: AbilityFilters;
  onFiltersChange: (filters: AbilityFilters) => void;
  onClearAll: () => void;
}

export default function AbilitySearchBar({
  options,
  filters,
  onFiltersChange,
  onClearAll,
}: AbilitySearchBarProps) {
  const { t } = useTranslation();

  const hasActiveFilters =
    filters.query !== '' ||
    filters.kinds.length > 0 ||
    filters.attributes.length > 0 ||
    filters.parents.length > 0 ||
    filters.genes.length > 0;

  const selects = [
    {
      field: 'kinds',
      options: options.kinds,
      placeholder: t.ability.kind,
    },
    {
      field: 'attributes',
      options: options.attributes,
      placeholder: t.ability.attribute,
    },
    {
      field: 'parents',
      options: options.parents,
      placeholder: t.ability.parentAttribute,
    },
    {
      field: 'genes',
      options: options.genes,
      placeholder: t.ability.canDropAsGene,
    },
  ] as const;

  return (
    <Paper elevation={2} sx={{ p: 3, mb: 2 }}>
      <Box
        sx={{
          mb: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant="h6" component="h2">
          {t.common.filters}
        </Typography>
        {hasActiveFilters && (
          <Chip
            label={t.common.clearFilters}
            onClick={onClearAll}
            variant="outlined"
            size="small"
            sx={{ cursor: 'pointer' }}
          />
        )}
      </Box>

      <Box
        sx={{
          display: 'flex',
          gap: 2,
          flexDirection: { xs: 'column', lg: 'row' },
          alignItems: { xs: 'stretch', lg: 'flex-start' },
        }}
      >
        <Box sx={{ flex: { xs: 1, lg: 2 } }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder={t.common.name}
            value={filters.query}
            onChange={(e) =>
              onFiltersChange({ ...filters, query: e.target.value })
            }
            InputProps={{
              startAdornment: (
                <SearchIcon sx={{ mr: 1, color: 'action.active' }} />
              ),
            }}
          />
        </Box>

        {selects.map(({ field, options: fieldOptions, placeholder }) => (
          <Box key={field} sx={{ flex: 1, minWidth: 200 }}>
            <OptionAutocomplete
              options={fieldOptions}
              selected={filters[field]}
              placeholder={placeholder}
              onChange={(selected) =>
                onFiltersChange({ ...filters, [field]: selected })
              }
            />
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
