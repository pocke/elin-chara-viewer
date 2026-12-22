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
import { normalizeForSearch } from '@/lib/searchUtils';
import { useTranslation } from '@/lib/simple-i18n';
import { ThingListCategory } from '@/lib/thingPage';

interface ThingSearchBarProps {
  searchQuery: string;
  selectedCategories: string[];
  categories: ThingListCategory[];
  onSearchChange: (search: string) => void;
  onCategoryChange: (categories: string[]) => void;
  onClearAllFilters: () => void;
}

export default function ThingSearchBar({
  searchQuery,
  selectedCategories,
  categories,
  onSearchChange,
  onCategoryChange,
  onClearAllFilters,
}: ThingSearchBarProps) {
  const { t } = useTranslation();
  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );
  const categoryIds = useMemo(
    () => categories.map((category) => category.id),
    [categories]
  );

  // Matches the Japanese and the English name of the category or an ancestor.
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

  const hasActiveFilters = searchQuery || selectedCategories.length > 0;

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
      </Box>
    </Paper>
  );
}
