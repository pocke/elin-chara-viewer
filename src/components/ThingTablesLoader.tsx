'use client';

import { Alert, Box, CircularProgress } from '@mui/material';
import { ReactNode, useEffect, useState } from 'react';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import {
  ArchivedTables,
  loadThingTables,
  loadZoneThingTables,
  thingTablesLoaded,
} from '@/lib/thingTables';

interface ThingTablesLoaderProps {
  version: GameVersion;
  // The tables that an archived version has.
  tables?: readonly string[];
  // The index entry of an archived version, for a page that needs the initial
  // placement of the things from the start.
  zoneThingsOf?: ArchivedTables;
  children: ReactNode;
}

export function ThingTablesError() {
  const { t } = useTranslation();
  return (
    <Box sx={{ p: 3 }}>
      <Alert severity="error">{t.thing.loadFailed}</Alert>
    </Box>
  );
}

export function ThingTablesSpinner() {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '50vh',
      }}
    >
      <CircularProgress />
    </Box>
  );
}

export type ThingTablesStatus = 'idle' | 'loading' | 'loaded' | 'failed';

/**
 * Loads the thing tables of the version while enabled. The status is loaded
 * at once when they are registered already, such as in an archived version.
 */
export function useThingTablesStatus(
  version: GameVersion,
  enabled: boolean
): ThingTablesStatus {
  const [result, setResult] = useState<{
    version: GameVersion;
    status: 'loaded' | 'failed';
  } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    loadThingTables(version)
      .then(() => {
        if (!cancelled) setResult({ version, status: 'loaded' });
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setResult({ version, status: 'failed' });
      });

    return () => {
      cancelled = true;
    };
  }, [version, enabled]);

  if (!enabled) return 'idle';
  if (thingTablesLoaded(version)) return 'loaded';
  return result?.version === version ? result.status : 'loading';
}

/**
 * Renders the children once the thing tables, and with zoneThingsOf those of
 * the initial placement, are registered.
 */
export default function ThingTablesLoader({
  version,
  tables,
  zoneThingsOf,
  children,
}: ThingTablesLoaderProps) {
  const [loadedVersion, setLoadedVersion] = useState<GameVersion | null>(null);
  const [failedVersion, setFailedVersion] = useState<GameVersion | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      loadThingTables(version, tables),
      zoneThingsOf && loadZoneThingTables(version, zoneThingsOf),
    ])
      .then(() => {
        if (!cancelled) setLoadedVersion(version);
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setFailedVersion(version);
      });

    return () => {
      cancelled = true;
    };
  }, [version, tables, zoneThingsOf]);

  if (failedVersion === version) {
    return <ThingTablesError />;
  }

  if (loadedVersion !== version) {
    return <ThingTablesSpinner />;
  }

  return <>{children}</>;
}
