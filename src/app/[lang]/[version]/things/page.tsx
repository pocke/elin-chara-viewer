import { CurrentVersion, GAME_VERSIONS } from '@/lib/db';
import '@/lib/bundledThingData';
import { thingCategoryTree, thingListData } from '@/lib/thingPage';
import ThingPageClient from './ThingPageClient';
import { Metadata } from 'next';
import { generateAlternates } from '@/lib/metadata';
import { resources, toLanguage } from '@/lib/i18n-resources';

export async function generateMetadata(props: {
  params: Promise<{ lang: string; version: string }>;
}): Promise<Metadata> {
  const { lang: langParam, version } = await props.params;
  const lang = toLanguage(langParam);
  const pathname = `/${lang}/${version}/things`;
  const canonicalPathname = version !== 'EA' ? `/${lang}/EA/things` : pathname;
  const t = resources[lang].common;

  return {
    title: `${t.browseThings} - ${t.title}`,
    description: resources[lang].pageMeta.things.description,
    alternates: generateAlternates(lang, canonicalPathname),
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

interface PageProps {
  params: Promise<{ lang: string; version: CurrentVersion }>;
}

export default async function ThingPage({ params }: PageProps) {
  const { lang, version } = await params;

  return (
    <ThingPageClient
      data={thingListData(version, toLanguage(lang))}
      categoryTree={thingCategoryTree(version, toLanguage(lang))}
      version={version}
    />
  );
}
