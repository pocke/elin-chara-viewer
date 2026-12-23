'use client';
import {
  Autocomplete,
  Box,
  Chip,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { useCallback, useMemo } from 'react';
import { FieldOption } from '@/lib/advancedSearchTypes';
import { normalizeForSearch } from '@/lib/searchUtils';
import { useTranslation } from '@/lib/simple-i18n';
import { ThingFlag, ThingListCategory } from '@/lib/thingPage';
import { ThingSearchState } from '@/lib/thingSearch';

interface ThingSearchBarProps {
  state: ThingSearchState;
  categories: ThingListCategory[];
  enchantOptions: FieldOption[];
  materialOptions: FieldOption[];
  flagOptions: FieldOption[];
  onSearchChange: (search: string) => void;
  onCategoryChange: (categories: string[]) => void;
  onEnchantChange: (enchants: string[]) => void;
  onMaterialChange: (materials: string[]) => void;
  onFlagChange: (flags: ThingFlag[]) => void;
  onClearAllFilters: () => void;
}

interface OptionAutocompleteProps<K extends string> {
  options: FieldOption[];
  value: K[];
  placeholder: string;
  onChange: (value: K[]) => void;
}

// Searches both Japanese and English names with hiragana/katakana
// normalization, as the filters of the chara list do.
function OptionAutocomplete<K extends string>({
  options,
  value,
  placeholder,
  onChange,
}: OptionAutocompleteProps<K>) {
  const optionByKey = useMemo(
    () => new Map(options.map((option) => [option.key, option])),
    [options]
  );
  const keys = useMemo(
    () => options.map((option) => option.key as K),
    [options]
  );
  const filter = useCallback(
    (optionKeys: K[], { inputValue }: { inputValue: string }) => {
      const normalizedInput = normalizeForSearch(inputValue);
      if (!normalizedInput) return optionKeys;
      return optionKeys.filter((key) => {
        const option = optionByKey.get(key);
        return (
          option !== undefined &&
          (normalizeForSearch(option.nameJa).includes(normalizedInput) ||
            normalizeForSearch(option.nameEn).includes(normalizedInput))
        );
      });
    },
    [optionByKey]
  );
  const labelOf = (key: K) => optionByKey.get(key)?.displayName ?? key;

  return (
    <Autocomplete
      multiple
      value={value}
      onChange={(_, newValue) => onChange(newValue)}
      options={keys}
      filterOptions={filter}
      getOptionKey={(option) => option}
      getOptionLabel={labelOf}
      renderTags={(tags, getTagProps) =>
        tags.map((option, index) => (
          <Chip
            variant="outlined"
            label={labelOf(option)}
            size="small"
            {...getTagProps({ index })}
            key={option}
          />
        ))
      }
      renderInput={(params) => (
        <TextField
          {...params}
          variant="outlined"
          placeholder={placeholder}
          size="small"
        />
      )}
    />
  );
}

export default function ThingSearchBar({
  state,
  categories,
  enchantOptions,
  materialOptions,
  flagOptions,
  onSearchChange,
  onCategoryChange,
  onEnchantChange,
  onMaterialChange,
  onFlagChange,
  onClearAllFilters,
}: ThingSearchBarProps) {
  const { query: searchQuery, categories: selectedCategories } = state;
  const { t } = useTranslation();
  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );
  const categoryIds = useMemo(
    () => categories.map((category) => category.id),
    [categories]
  );

  const categoryFilter = useCallback(
    (optionKeys: string[], { inputValue }: { inputValue: string }) => {
      const normalizedInput = normalizeForSearch(inputValue);
      if (!normalizedInput) return optionKeys;
      return optionKeys.filter((key) => {
        const category = categoryById.get(key);
        return (
          category !== undefined &&
          category.searchNames.some((name) =>
            normalizeForSearch(name).includes(normalizedInput)
          )
        );
      });
    },
    [categoryById]
  );

  const hasActiveFilters =
    searchQuery ||
    selectedCategories.length > 0 ||
    state.enchants.length > 0 ||
    state.materials.length > 0 ||
    state.flags.length > 0;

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
            onClick={onClearAllFilters}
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
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            InputProps={{
              startAdornment: (
                <SearchIcon sx={{ mr: 1, color: 'action.active' }} />
              ),
            }}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Autocomplete
            multiple
            value={selectedCategories}
            onChange={(_, value) => onCategoryChange(value)}
            options={categoryIds}
            getOptionKey={(option) => option}
            filterOptions={categoryFilter}
            getOptionLabel={(option) =>
              categoryById.get(option)?.label ?? option
            }
            renderTags={(value, getTagProps) =>
              value.map((option, index) => (
                <Chip
                  variant="outlined"
                  label={categoryById.get(option)?.label ?? option}
                  size="small"
                  {...getTagProps({ index })}
                  key={option}
                />
              ))
            }
            renderInput={(params) => (
              <TextField
                {...params}
                variant="outlined"
                placeholder={t.thing.categoryFilter}
                size="small"
              />
            )}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <OptionAutocomplete
            options={enchantOptions}
            value={state.enchants}
            placeholder={t.thing.enchants}
            onChange={onEnchantChange}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <OptionAutocomplete
            options={materialOptions}
            value={state.materials}
            placeholder={t.thing.material}
            onChange={onMaterialChange}
          />
        </Box>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <OptionAutocomplete<ThingFlag>
            options={flagOptions}
            value={state.flags}
            placeholder={t.thing.flags}
            onChange={onFlagChange}
          />
        </Box>
      </Box>
    </Paper>
  );
}
