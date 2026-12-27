'use client';
import { Box, Divider, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import ZonePlacementChips from '@/components/ZonePlacementChips';
import { ArchivedVersion } from '@/lib/archive';
import { GameVersion } from '@/lib/db';
import { ThingPlacement } from '@/lib/models/zoneChara';
import { thingPlacements } from '@/lib/models/zoneThing';
import { useTranslation } from '@/lib/simple-i18n';
import { loadZoneThingTables } from '@/lib/thingTables';
import { ThingCollapsedSection } from './ThingRecipes';

export type ArchivedTables = Pick<ArchivedVersion, 'tables' | 'extraTables'>;

/**
 * The initial placement of the thing, which appears once its tables arrive. It
 * stays away when they cannot be read, as the rest of the page does without it.
 */
export default function ThingPlacementSection({
  version,
  id,
  archived,
}: {
  version: GameVersion;
  id: string;
  archived?: ArchivedTables;
}) {
  const { t } = useTranslation();
  const [result, setResult] = useState<{
    version: GameVersion;
    id: string;
    placements: ThingPlacement[] | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    loadZoneThingTables(version, archived)
      .then(() => {
        if (cancelled) return;
        setResult({ version, id, placements: thingPlacements(version, id) });
      })
      .catch((error) => {
        console.error(error);
      });

    return () => {
      cancelled = true;
    };
  }, [version, id, archived]);

  if (result?.version !== version || result.id !== id || !result.placements) {
    return null;
  }
  const { placements } = result;

  return (
    <>
      <Divider sx={{ my: 3 }} />
      {placements.length === 0 ? (
        <Box>
          <Typography
            variant="h6"
            component="h2"
            color="text.secondary"
            gutterBottom
          >
            {t.common.initialPlacement}
          </Typography>
          <Typography variant="body1">
            {t.common.initialPlacementNone}
          </Typography>
        </Box>
      ) : (
        <ThingCollapsedSection
          key={id}
          heading={`${t.common.initialPlacement} (${placements.length})`}
        >
          <ZonePlacementChips placements={placements} />
        </ThingCollapsedSection>
      )}
    </>
  );
}
