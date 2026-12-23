'use client';
import { Container, Typography, Box } from '@mui/material';
import { AutoAwesome as AbilityIcon } from '@mui/icons-material';
import { useTranslation } from '@/lib/simple-i18n';
import { Suspense, useMemo } from 'react';
import { Ability } from '@/lib/models/ability';
import { type ElementRow } from '@/lib/models/element';
import { GameVersion } from '@/lib/db';
import AbilityListClient from './AbilityListClient';

interface AbilityPageClientProps {
  abilityRows: ElementRow[];
  version: GameVersion;
}

export default function AbilityPageClient({
  abilityRows,
  version,
}: AbilityPageClientProps) {
  const { t } = useTranslation();
  const abilities = useMemo(
    () => abilityRows.map((row) => new Ability(version, row)),
    [abilityRows, version]
  );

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

        <Suspense fallback={<div>{t.common.loading}...</div>}>
          <AbilityListClient abilities={abilities} version={version} />
        </Suspense>
      </Box>
    </Container>
  );
}
