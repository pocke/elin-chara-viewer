'use client';

import ArchivedVersionProvider from '@/components/ArchivedVersionProvider';
import ThingTablesLoader from '@/components/ThingTablesLoader';
import { ArchivedVersion } from '@/lib/archive';
import ThingDetailView from './ThingDetailView';

export default function ArchivedThingDetailPage({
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
      <ThingTablesLoader version={entry.slug} tables={entry.tables}>
        <ThingDetailView version={entry.slug} id={id} archived={entry} />
      </ThingTablesLoader>
    </ArchivedVersionProvider>
  );
}
