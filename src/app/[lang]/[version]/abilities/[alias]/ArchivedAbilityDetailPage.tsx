'use client';

import { Alert, Box } from '@mui/material';
import ArchivedVersionProvider from '@/components/ArchivedVersionProvider';
import { ArchivedVersion } from '@/lib/archive';
import { abilityDetailRows } from '@/lib/pageData';
import { useTranslation } from '@/lib/simple-i18n';
import AbilityDetailClient from './AbilityDetailClient';

interface ArchivedAbilityDetailPageProps {
  entry: ArchivedVersion;
  alias: string;
}

function Content({ version, alias }: { version: string; alias: string }) {
  const { t } = useTranslation();
  const rows = abilityDetailRows(version, alias);

  if (!rows) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">{t.common.notFound}</Alert>
      </Box>
    );
  }

  return (
    <AbilityDetailClient
      elementRow={rows.elementRow}
      normalCharas={rows.normalCharas}
      partyCharas={rows.partyCharas}
      refs={rows.refs}
      version={version}
    />
  );
}

export default function ArchivedAbilityDetailPage({
  entry,
  alias,
}: ArchivedAbilityDetailPageProps) {
  return (
    <ArchivedVersionProvider
      slug={entry.slug}
      hasFeatModifier={entry.featModifier}
      tables={entry.tables}
      extraTables={entry.extraTables}
    >
      <Content version={entry.slug} alias={alias} />
    </ArchivedVersionProvider>
  );
}
