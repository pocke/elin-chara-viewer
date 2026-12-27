'use client';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import ZonePlacementChips from '@/components/ZonePlacementChips';
import { GameVersion } from '@/lib/db';
import { ThingPlacement } from '@/lib/models/zoneChara';
import {
  hasThingPlacementSection,
  thingPlacements,
} from '@/lib/models/zoneThing';
import { useTranslation } from '@/lib/simple-i18n';
import {
  ArchivedTables,
  hasZoneThingTables,
  loadZoneThingTables,
} from '@/lib/thingTables';
import { ThingCollapsedSection } from './ThingRecipes';

interface ThingPlacementSectionProps {
  version: GameVersion;
  id: string;
  archived?: ArchivedTables;
}

/**
 * The initial placement of the thing. Its tables arrive after the page is
 * shown, so the closed section has the same height whatever they turn out to
 * hold, even when they cannot be read.
 */
export default function ThingPlacementSection(
  props: ThingPlacementSectionProps
) {
  const { version, id, archived } = props;
  if (!hasZoneThingTables(archived) || !hasThingPlacementSection(version, id)) {
    return null;
  }

  return (
    <>
      <Divider sx={{ my: 3 }} />
      <Placements key={`${version}/${id}`} {...props} />
    </>
  );
}

function Placements({ version, id, archived }: ThingPlacementSectionProps) {
  const { t } = useTranslation();
  const [attempt, setAttempt] = useState(1);
  const [result, setResult] = useState<ThingPlacement[] | 'failed' | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;

    loadZoneThingTables(version, archived)
      .then(() => {
        if (cancelled) return;
        const placements = thingPlacements(version, id);
        if (!placements) {
          throw new Error(`No zone tables for version ${version}`);
        }
        setResult(placements);
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setResult('failed');
      });

    return () => {
      cancelled = true;
    };
  }, [version, id, archived, attempt]);

  const retry = () => {
    setResult(null);
    setAttempt((made) => made + 1);
  };

  const content = (() => {
    if (result === null) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <CircularProgress size={24} />
        </Box>
      );
    }
    if (result === 'failed') {
      return (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={retry}>
              {t.common.retry}
            </Button>
          }
        >
          {t.thing.loadFailed}
        </Alert>
      );
    }
    return result.length === 0 ? (
      <Typography variant="body1">{t.common.initialPlacementNone}</Typography>
    ) : (
      <ZonePlacementChips placements={result} />
    );
  })();

  return (
    <ThingCollapsedSection
      heading={
        <>
          {t.common.initialPlacement}{' '}
          {/* The width is kept from the start, as a count that arrives later
              would wrap the heading on a narrow screen. */}
          <Box
            component="span"
            sx={{ display: 'inline-block', minWidth: '2.5em' }}
          >
            {Array.isArray(result) && `(${result.length})`}
          </Box>
        </>
      }
    >
      {content}
    </ThingCollapsedSection>
  );
}
