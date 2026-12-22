'use client';

import { Alert, Box, CircularProgress } from '@mui/material';
import { ReactNode, useEffect, useState } from 'react';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import { loadThingTables } from '@/lib/thingTables';

interface ThingTablesLoaderProps {
  version: GameVersion;
  children: ReactNode;
}

/** Renders the children once the thing tables of the version are registered. */
export default function ThingTablesLoader({
  version,
  children,
}: ThingTablesLoaderProps) {
  const { t } = useTranslation();
  const [loadedVersion, setLoadedVersion] = useState<GameVersion | null>(null);
  const [failedVersion, setFailedVersion] = useState<GameVersion | null>(null);

  useEffect(() => {
    let cancelled = false;

    loadThingTables(version)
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
  }, [version]);

  if (failedVersion === version) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{t.thing.loadFailed}</Alert>
      </Box>
    );
  }

  if (loadedVersion !== version) {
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

  return <>{children}</>;
}
