import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { CurrentVersion, GAME_VERSIONS } from '@/lib/db';
import '@/lib/bundledThingData';
import {
  generateAlternates,
  getCanonicalVersionForThingCategory,
} from '@/lib/metadata';
import { resources, toLanguage } from '@/lib/i18n-resources';
import { categoryPathLabel } from '@/lib/models/thing';
import { thingCategoryPageData, thingCategoryPageIds } from '@/lib/thingPage';
import { thingCategoryPath } from '@/lib/thingCategories';
import ThingCategoryPageClient from '../ThingCategoryPageClient';

const safeDecode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

interface PageProps {
  params: Promise<{ lang: string; version: CurrentVersion; id: string }>;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { lang: langParam, version, id: rawId } = await props.params;
  const lang = toLanguage(langParam);
  const id = safeDecode(rawId);
  const label = categoryPathLabel(version, id, lang);
  const canonicalVersion = getCanonicalVersionForThingCategory(version, id);
  const { description } = resources[lang].pageMeta.thingCategory;

  return {
    title: `${label} - ${resources[lang].common.things}`,
    description: description.replace('{{category}}', () => label),
    alternates: generateAlternates(
      lang,
      thingCategoryPath(lang, canonicalVersion, id)
    ),
  };
}

export function generateStaticParams() {
  const params = [];
  for (const lang of ['ja', 'en']) {
    for (const version of GAME_VERSIONS) {
      for (const id of thingCategoryPageIds(version)) {
        params.push({ lang, version, id });
      }
    }
  }
  return params;
}

export default async function ThingCategoryPage({ params }: PageProps) {
  const { lang, version, id: rawId } = await params;
  const data = thingCategoryPageData(
    version,
    safeDecode(rawId),
    toLanguage(lang)
  );
  if (!data) notFound();

  return <ThingCategoryPageClient data={data} version={version} />;
}
