import { CurrentVersion, GAME_VERSIONS } from '@/lib/db';
import { Metadata } from 'next';
import { resources, toLanguage } from '@/lib/i18n-resources';
import ThingDetailShell from './ThingDetailShell';

// One page serves every item of the version, so it is kept out of the index.
export async function generateMetadata(props: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await props.params;
  const t = resources[toLanguage(lang)].common;

  return {
    title: `${t.browseThings} - ${t.title}`,
    robots: { index: false, follow: false },
  };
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
