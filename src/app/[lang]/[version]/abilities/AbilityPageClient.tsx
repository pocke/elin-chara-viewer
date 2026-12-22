'use client';
import { Container, Typography, Box } from '@mui/material';
import { AutoAwesome as AbilityIcon } from '@mui/icons-material';
import { useTranslation } from '@/lib/simple-i18n';
import { Suspense, useMemo, useState } from 'react';
import { Ability } from '@/lib/models/ability';
import { type ElementRow } from '@/lib/models/element';
import { GameVersion } from '@/lib/db';
import DataGridAbilityTable from './DataGridAbilityTable';
import AbilitySearchBar from './AbilitySearchBar';
import { normalizeForSearch } from '@/lib/searchUtils';

interface AbilityPageClientProps {
  abilityRows: ElementRow[];
  version: GameVersion;
}

export default function AbilityPageClient({
  abilityRows,
  version,
}: AbilityPageClientProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');

  const abilities = useMemo(
    () => abilityRows.map((row) => new Ability(version, row)),
    [abilityRows, version]
  );

  const filteredAbilities = useMemo(() => {
    if (!searchQuery) return abilities;

    const normalizedQuery = normalizeForSearch(searchQuery);
    return abilities.filter((ability) => {
      // Search both Japanese and English names
      const nameJa = normalizeForSearch(ability.name('ja'));
      const nameEn = normalizeForSearch(ability.name('en'));
      return (
        nameJa.includes(normalizedQuery) || nameEn.includes(normalizedQuery)
      );
    });
  }, [abilities, searchQuery]);

  return (
    <Container maxWidth="xl">
      <Box sx={{ my: 4 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            columnGap: 2,
            rowGap: 1,
            mb: 3,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <AbilityIcon sx={{ mr: 2, fontSize: 40 }} />
            <Typography variant="h3" component="h1">
              {t.common.abilities}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            {t.pageMeta.abilities.description}
          </Typography>
        </Box>

        <AbilitySearchBar
          initialSearchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <Suspense fallback={<div>{t.common.loading}...</div>}>
          <DataGridAbilityTable
            abilities={filteredAbilities}
            version={version}
          />
        </Suspense>
      </Box>
    </Container>
  );
}
