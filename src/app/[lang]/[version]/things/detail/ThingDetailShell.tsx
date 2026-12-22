'use client';
import { Box, CircularProgress } from '@mui/material';
import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import ThingTablesLoader from '@/components/ThingTablesLoader';
import { GameVersion } from '@/lib/db';
import ThingDetailView from './ThingDetailView';

const subscribe = () => () => {};

const safeDecode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

function Loading() {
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

// Every item of a current version is served by this one prerendered page
// through a rewrite, so the id is read from the browser's URL after the mount.
// Before it, the prerendered path holds `detail` in place of the id.
export default function ThingDetailShell({
  version,
}: {
  version: GameVersion;
}) {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  if (!mounted) return <Loading />;

  const id = safeDecode(pathname.split('/')[4] ?? '');

  return (
    <ThingTablesLoader version={version}>
      <ThingDetailView version={version} id={id} />
    </ThingTablesLoader>
  );
}
