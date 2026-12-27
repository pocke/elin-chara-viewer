'use client';

import { Alert, Box } from '@mui/material';
import ArchivedVersionProvider from '@/components/ArchivedVersionProvider';
import { ArchivedVersion } from '@/lib/archive';
import { ElementAttacks, elementByAlias } from '@/lib/models/element';
import { zonePlacements } from '@/lib/models/zoneChara';
import { charaDetailRow } from '@/lib/pageData';
import { useTranslation } from '@/lib/simple-i18n';
import CharaDetailClient from './CharaDetailClient';

interface ArchivedCharaDetailPageProps {
  entry: ArchivedVersion;
  baseId: string;
  variantElement: ElementAttacks | null;
}

// The archive host serves CSVs the app did not export itself; a table that does
// not parse must not take the whole chara page down.
const safeZonePlacements = (version: string, baseId: string) => {
  try {
    return zonePlacements(version, baseId);
  } catch (error) {
    console.error(error);
    return null;
  }
};

function Content({
  version,
  versionName,
  baseId,
  variantElement,
}: {
  version: string;
  versionName: string;
  baseId: string;
  variantElement: ElementAttacks | null;
}) {
  const { t } = useTranslation();
  const charaRow = charaDetailRow(version, baseId);

  if (
    !charaRow ||
    (variantElement && !elementByAlias(version, variantElement))
  ) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">{t.common.notFound}</Alert>
      </Box>
    );
  }

  return (
    <CharaDetailClient
      charaRow={charaRow}
      variantElement={variantElement}
      version={version}
      versionName={versionName}
      placements={safeZonePlacements(version, baseId)}
    />
  );
}

export default function ArchivedCharaDetailPage({
  entry,
  baseId,
  variantElement,
}: ArchivedCharaDetailPageProps) {
  return (
    <ArchivedVersionProvider
      slug={entry.slug}
      hasFeatModifier={entry.featModifier}
      tables={entry.tables}
      extraTables={entry.extraTables}
    >
      <Content
        version={entry.slug}
        versionName={entry.version}
        baseId={baseId}
        variantElement={variantElement}
      />
    </ArchivedVersionProvider>
  );
}
