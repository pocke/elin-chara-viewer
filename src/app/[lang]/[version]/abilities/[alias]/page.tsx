import { CurrentVersion, GAME_VERSIONS } from '@/lib/db';
import { Ability } from '@/lib/models/ability';
import { abilityDetailRows, abilityIndexRows } from '@/lib/pageData';
import AbilityDetailClient from './AbilityDetailClient';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { resources, toLanguage } from '@/lib/i18n-resources';
import {
  generateAlternates,
  getCanonicalVersionForAbility,
} from '@/lib/metadata';

export const generateMetadata = async (props: {
  params: Promise<{ alias: string; lang: string; version: CurrentVersion }>;
}): Promise<Metadata> => {
  const params = await props.params;
  const decodedAlias = decodeURIComponent(params.alias);
  const version = params.version;

  const rows = abilityDetailRows(version, decodedAlias);

  if (!rows) {
    return {};
  }

  const lang = toLanguage(params.lang);
  const ability = new Ability(version, rows.elementRow);
  const abilityName = ability.name(lang);
  const appTitle = resources[lang].common.title;
  const description = ability.detail(lang);

  const canonicalVersion = getCanonicalVersionForAbility(version, decodedAlias);
  const canonicalPathname = `/${lang}/${canonicalVersion}/abilities/${params.alias}`;

  return {
    title: `${abilityName} - ${appTitle}`,
    description: description || undefined,
    alternates: generateAlternates(lang, canonicalPathname),
    openGraph: {
      title: `${abilityName} - ${appTitle}`,
      description: description || undefined,
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: `${abilityName} - ${appTitle}`,
      description: description || undefined,
    },
  };
};

export const generateStaticParams = () => {
  const params = [];

  for (const lang of ['ja', 'en']) {
    for (const version of GAME_VERSIONS) {
      for (const row of abilityIndexRows(version)) {
        params.push({ lang, version, alias: row.alias });
      }
    }
  }

  return params;
};

export default async function AbilityPage(props: {
  params: Promise<{ alias: string; version: CurrentVersion }>;
}) {
  const params = await props.params;
  const decodedAlias = decodeURIComponent(params.alias);
  const version = params.version;

  const rows = abilityDetailRows(version, decodedAlias);

  if (!rows) {
    notFound();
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
