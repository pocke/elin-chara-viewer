'use client';
import { Container, Typography, Box } from '@mui/material';
import { Inventory2 as InventoryIcon } from '@mui/icons-material';
import { Suspense } from 'react';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import { ThingListData } from '@/lib/thingPage';
import DataGridThingTable from './DataGridThingTable';

interface ThingPageClientProps {
  data: ThingListData;
  version: GameVersion;
}

export default function ThingPageClient({
  data,
  version,
}: ThingPageClientProps) {
  const { t } = useTranslation();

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
            <InventoryIcon sx={{ mr: 2, fontSize: 40 }} />
            <Typography variant="h3" component="h1">
              {t.common.browseThings}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            {t.pageMeta.things.description}
          </Typography>
        </Box>

        <Suspense fallback={<div>{t.common.loading}...</div>}>
          <DataGridThingTable data={data} version={version} />
        </Suspense>
      </Box>
    </Container>
  );
}
