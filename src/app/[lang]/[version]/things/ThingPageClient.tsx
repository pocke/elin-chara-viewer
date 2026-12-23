'use client';
import { Container, Typography, Box } from '@mui/material';
import { Inventory2 as InventoryIcon } from '@mui/icons-material';
import { Suspense } from 'react';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import { ThingCategoryTreeNode, ThingListData } from '@/lib/thingPage';
import DataGridThingTable from './DataGridThingTable';
import ThingCategoryTree from './ThingCategoryTree';

interface ThingPageClientProps {
  data: ThingListData;
  categoryTree: ThingCategoryTreeNode[];
  version: GameVersion;
}

export default function ThingPageClient({
  data,
  categoryTree,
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
              {t.common.things}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            {t.pageMeta.things.description}
          </Typography>
        </Box>

        <ThingCategoryTree tree={categoryTree} version={version} />

        <Suspense fallback={<div>{t.common.loading}...</div>}>
          <DataGridThingTable data={data} version={version} />
        </Suspense>
      </Box>
    </Container>
  );
}
