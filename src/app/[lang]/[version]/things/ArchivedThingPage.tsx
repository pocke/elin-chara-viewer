'use client';

import { useMemo } from 'react';
import ArchivedVersionProvider from '@/components/ArchivedVersionProvider';
import ThingTablesLoader from '@/components/ThingTablesLoader';
import { ArchivedVersion } from '@/lib/archive';
import { useTranslation } from '@/lib/simple-i18n';
import { thingCategoryTree, thingListData } from '@/lib/thingPage';
import ThingPageClient from './ThingPageClient';

// A child component, because props passed to children are evaluated before
// the provider renders and the version's CSVs are not registered yet then.
function Content({ version }: { version: string }) {
  const { language } = useTranslation();
  const data = useMemo(
    () => thingListData(version, language),
    [version, language]
  );
  const categoryTree = useMemo(
    () => thingCategoryTree(version, language),
    [version, language]
  );
  return (
    <ThingPageClient
      data={data}
      categoryTree={categoryTree}
      version={version}
    />
  );
}

export default function ArchivedThingPage({
  entry,
}: {
  entry: ArchivedVersion;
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
        <Content version={entry.slug} />
      </ThingTablesLoader>
    </ArchivedVersionProvider>
  );
}
