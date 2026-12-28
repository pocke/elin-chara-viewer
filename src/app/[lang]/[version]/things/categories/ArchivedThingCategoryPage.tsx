'use client';

import { Alert, Box, Button } from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { useEffect, useMemo } from 'react';
import ArchivedVersionProvider from '@/components/ArchivedVersionProvider';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import ThingTablesLoader from '@/components/ThingTablesLoader';
import { ArchivedVersion } from '@/lib/archive';
import { useTranslation } from '@/lib/simple-i18n';
import { thingCategoryPageData } from '@/lib/thingPage';
import ThingCategoryPageClient from './ThingCategoryPageClient';

// A child component, because the version's CSVs are registered only after the
// provider and the loader have rendered.
function Content({ version, id }: { version: string; id: string }) {
  const { t, language } = useTranslation();
  const data = useMemo(
    () => thingCategoryPageData(version, id, language),
    [version, id, language]
  );

  const name = data?.name;
  useEffect(() => {
    if (name) document.title = `${name} - ${t.common.title}`;
  }, [name, t.common.title]);

  if (!data) {
    return (
      <Box sx={{ p: 3 }}>
        <Button
          component={Link}
          href={`/${language}/${version}/things`}
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 3 }}
          variant="outlined"
        >
          {t.common.backToThings}
        </Button>
        <Alert severity="warning">{t.common.notFound}</Alert>
      </Box>
    );
  }

  return <ThingCategoryPageClient key={id} data={data} version={version} />;
}

export default function ArchivedThingCategoryPage({
  entry,
  id,
}: {
  entry: ArchivedVersion;
  id: string;
}) {
  return (
    <ArchivedVersionProvider
      slug={entry.slug}
      hasFeatModifier={entry.featModifier}
      tables={entry.tables}
      extraTables={entry.extraTables}
    >
      <ThingTablesLoader
        version={entry.slug}
        tables={entry.tables}
        zoneThingsOf={entry}
      >
        <Content version={entry.slug} id={id} />
      </ThingTablesLoader>
    </ArchivedVersionProvider>
  );
}
