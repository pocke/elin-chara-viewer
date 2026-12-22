'use client';
import { Autocomplete, Box, Chip, Paper, TextField } from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { useMemo } from 'react';
import { useTranslation } from '@/lib/simple-i18n';
import { ThingListCategory } from '@/lib/thingPage';

interface ThingSearchBarProps {
  searchQuery: string;
  selectedCategories: string[];
  categories: ThingListCategory[];
  onSearchChange: (search: string) => void;
  onCategoryChange: (categories: string[]) => void;
}

export default function ThingSearchBar({
  searchQuery,
  selectedCategories,
  categories,
  onSearchChange,
  onCategoryChange,
}: ThingSearchBarProps) {
  const { t } = useTranslation();
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  );
  const categoryIds = useMemo(
    () => categories.map((category) => category.id),
    [categories]
  );

  return (
    <Paper elevation={2} sx={{ p: 3, mb: 2 }}>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ flex: 1, minWidth: 240 }}>
          <TextField
            fullWidth
            size="small"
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
        <Box sx={{ flex: 2, minWidth: 240 }}>
          <Autocomplete
            multiple
            size="small"
            value={selectedCategories}
            onChange={(_, value) => onCategoryChange(value)}
            options={categoryIds}
            getOptionLabel={(option) => categoryNames.get(option) ?? option}
            // Categories such as resource and _resource share a name, which
            // would otherwise be the key of two options.
            renderOption={(props, option) => {
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
              const { key: _key, ...optionProps } = props;
              return (
                <li key={option} {...optionProps}>
                  {categoryNames.get(option) ?? option}
                </li>
              );
            }}
            renderTags={(value, getTagProps) =>
              value.map((option, index) => (
                <Chip
                  variant="outlined"
                  label={categoryNames.get(option) ?? option}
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
              />
            )}
          />
        </Box>
      </Box>
    </Paper>
  );
}
