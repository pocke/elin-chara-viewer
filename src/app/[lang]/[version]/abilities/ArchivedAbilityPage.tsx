'use client';

import ArchivedVersionProvider from '@/components/ArchivedVersionProvider';
import { ArchivedVersion } from '@/lib/archive';
import { abilityIndexRows } from '@/lib/pageData';
import AbilityPageClient from './AbilityPageClient';

// A child component, because props passed to children are evaluated before
// the provider renders and the version's CSVs are not registered yet then.
function Content({ version }: { version: string }) {
  return (
    <AbilityPageClient
      abilityRows={abilityIndexRows(version)}
      version={version}
    />
  );
}

export default function ArchivedAbilityPage({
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
      <Content version={entry.slug} />
    </ArchivedVersionProvider>
  );
}
