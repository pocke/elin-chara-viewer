import type { Metadata } from 'next';
import { BASE_URL } from './baseUrl';
import { CurrentVersion } from './db';
import { allFeats } from './models/feat';
import { abilityIndexRows, charaPageIds } from './pageData';
import { canonicalThingCategoryVersion } from './thingCategories';
import { thingCategoryPageIds } from './thingPage';

export { BASE_URL };

// Cache for EA IDs (computed once at build time)
let eaCharaIdsCache: Set<string> | null = null;
let eaFeatAliasesCache: Set<string> | null = null;
let eaAbilityAliasesCache: Set<string> | null = null;

function getEACharaIds(): Set<string> {
  if (!eaCharaIdsCache) {
    eaCharaIdsCache = new Set(charaPageIds('EA'));
  }
  return eaCharaIdsCache;
}

function getEAFeatAliases(): Set<string> {
  if (!eaFeatAliasesCache) {
    const feats = allFeats('EA');
    eaFeatAliasesCache = new Set(feats.map((feat) => feat.alias));
  }
  return eaFeatAliasesCache;
}

function getEAAbilityAliases(): Set<string> {
  if (!eaAbilityAliasesCache) {
    eaAbilityAliasesCache = new Set(
      abilityIndexRows('EA').map((row) => row.alias)
    );
  }
  return eaAbilityAliasesCache;
}

/**
 * Get canonical version for a chara page.
 * If current version is Nightly and EA has the same chara, returns 'EA'.
 * Otherwise returns the current version.
 */
export function getCanonicalVersionForChara(
  currentVersion: CurrentVersion,
  charaId: string
): CurrentVersion {
  if (currentVersion === 'EA') return 'EA';
  return getEACharaIds().has(charaId) ? 'EA' : 'Nightly';
}

/**
 * Get canonical version for a feat page.
 * If current version is Nightly and EA has the same feat, returns 'EA'.
 * Otherwise returns the current version.
 */
export function getCanonicalVersionForFeat(
  currentVersion: CurrentVersion,
  featAlias: string
): CurrentVersion {
  if (currentVersion === 'EA') return 'EA';
  return getEAFeatAliases().has(featAlias) ? 'EA' : 'Nightly';
}

/**
 * Get canonical version for an ability page.
 * If current version is Nightly and EA has the same ability, returns 'EA'.
 * Otherwise returns the current version.
 */
export function getCanonicalVersionForAbility(
  currentVersion: CurrentVersion,
  abilityAlias: string
): CurrentVersion {
  if (currentVersion === 'EA') return 'EA';
  return getEAAbilityAliases().has(abilityAlias) ? 'EA' : 'Nightly';
}

let eaThingCategoryIdsCache: Set<string> | null = null;

export function getCanonicalVersionForThingCategory(
  currentVersion: CurrentVersion,
  categoryId: string
): CurrentVersion {
  if (currentVersion === 'EA') return 'EA';
  eaThingCategoryIdsCache ??= new Set(thingCategoryPageIds('EA'));
  return canonicalThingCategoryVersion(
    currentVersion,
    eaThingCategoryIdsCache,
    categoryId
  );
}

/**
 * Generate alternates metadata for hreflang tags
 * @param lang - Current language ('ja' or 'en')
 * @param canonicalPathname - Canonical pathname (use same as pathname if no cross-version canonical)
 */
export function generateAlternates(
  lang: string,
  canonicalPathname: string
): Metadata['alternates'] {
  const otherLang = lang === 'ja' ? 'en' : 'ja';
  const otherPathname = canonicalPathname.replace(`/${lang}`, `/${otherLang}`);
  const jaPathname = lang === 'ja' ? canonicalPathname : otherPathname;
  const enPathname = lang === 'en' ? canonicalPathname : otherPathname;

  return {
    canonical: `${BASE_URL}${canonicalPathname}`,
    languages: {
      ja: `${BASE_URL}${jaPathname}`,
      en: `${BASE_URL}${enPathname}`,
      'x-default': `${BASE_URL}${jaPathname}`,
    },
  };
}
