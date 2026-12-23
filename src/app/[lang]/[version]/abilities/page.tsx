import { CurrentVersion, GAME_VERSIONS } from '@/lib/db';
import { abilityIndexRows } from '@/lib/pageData';
import AbilityPageClient from './AbilityPageClient';
import { Metadata } from 'next';
import { generateAlternates } from '@/lib/metadata';
import { resources, toLanguage } from '@/lib/i18n-resources';

export async function generateMetadata(props: {
  params: Promise<{ lang: string; version: string }>;
}): Promise<Metadata> {
  const { lang: langParam, version } = await props.params;
  const lang = toLanguage(langParam);
  const pathname = `/${lang}/${version}/abilities`;
  const canonicalPathname =
    version !== 'EA' ? `/${lang}/EA/abilities` : pathname;
  const t = resources[lang].common;

  return {
    title: `${t.browseAbilities} - ${t.title}`,
    description: resources[lang].pageMeta.abilities.description,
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
  params: Promise<{ version: CurrentVersion }>;
}

export default async function AbilityPage({ params }: PageProps) {
  const { version } = await params;

  return (
    <AbilityPageClient
      abilityRows={abilityIndexRows(version)}
      version={version}
    />
  );
}
