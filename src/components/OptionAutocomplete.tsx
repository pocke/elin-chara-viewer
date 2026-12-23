'use client';
import { useMemo } from 'react';
import { Autocomplete, Chip, TextField } from '@mui/material';
import { normalizeForSearch } from '@/lib/searchUtils';
import { type FieldOption } from '@/lib/advancedSearchTypes';

interface OptionAutocompleteProps {
  options: FieldOption[];
  selected: string[];
  placeholder: string;
  onChange: (selected: string[]) => void;
}

export default function OptionAutocomplete({
  options,
  selected,
  placeholder,
  onChange,
}: OptionAutocompleteProps) {
  const optionByKey = useMemo(
    () => new Map(options.map((opt) => [opt.key, opt])),
    [options]
  );
  const keys = useMemo(() => options.map((opt) => opt.key), [options]);
  const findOption = (key: string) => optionByKey.get(key);

  return (
    <Autocomplete
      multiple
      getOptionKey={(key) => key}
      value={selected}
      onChange={(_, newValue) => onChange(newValue)}
      options={keys}
      filterOptions={(keys, { inputValue }) => {
        const normalizedInput = normalizeForSearch(inputValue);
        if (!normalizedInput) return keys;
        return keys.filter((key) => {
          const option = findOption(key);
          return (
            option !== undefined &&
            (normalizeForSearch(option.nameJa).includes(normalizedInput) ||
              normalizeForSearch(option.nameEn).includes(normalizedInput))
          );
        });
      }}
      getOptionLabel={(key) => findOption(key)?.displayName ?? key}
      renderTags={(value, getTagProps) =>
        value.map((key, index) => (
          <Chip
            variant="outlined"
            label={findOption(key)?.displayName ?? key}
            size="small"
            {...getTagProps({ index })}
            key={key}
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
