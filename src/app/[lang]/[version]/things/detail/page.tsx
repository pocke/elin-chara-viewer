import { CurrentVersion, GAME_VERSIONS } from '@/lib/db';
import { Metadata } from 'next';
import { resources, toLanguage } from '@/lib/i18n-resources';
import ThingDetailShell from './ThingDetailShell';

// Nightly is kept out of the index, as it mostly repeats EA.
export async function generateMetadata(props: {
  params: Promise<{ lang: string; version: CurrentVersion }>;
}): Promise<Metadata> {
  const { lang, version } = await props.params;
  const t = resources[toLanguage(lang)].common;
  const title = `${t.browseThings} - ${t.title}`;

  // For EA, ThingDetailView adds the description of the item, so the one of the
  // root layout is removed.
  return version === 'EA'
    ? { title, description: null }
    : { title, robots: { index: false, follow: false } };
}

export function generateStaticParams() {
  const params = [];
  for (const lang of ['ja', 'en']) {
    for (const version of GAME_VERSIONS) {
      params.push({ lang, version });
    }
  }
  return params;
}

export default async function ThingDetailPage(props: {
  params: Promise<{ version: CurrentVersion }>;
}) {
  const { version } = await props.params;

  return <ThingDetailShell version={version} />;
}
