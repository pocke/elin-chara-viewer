'use client';

import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { isCurrentVersion } from './db';

const subscribe = () => () => {};

// The past version shells are prerendered as /<lang>/archive/..., but the
// browser hydrates them under the real /<lang>/EA-.../... URL. Until the
// mount, those paths are reduced to /<lang> so that both sides render the same.
// An item of a current version, /<lang>/<version>/things/<id>, is served by the
// prerendered /<lang>/<version>/things/detail the same way.
export function useSitePathname(): string {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const [, lang, version, section, id] = pathname.split('/');
  const isShellPath = version === 'archive' || version?.startsWith('EA-');
  const isThingPath =
    isCurrentVersion(version ?? '') && section === 'things' && Boolean(id);

  if (mounted) return pathname;
  if (isShellPath) return `/${lang}`;
  if (isThingPath) return `/${lang}/${version}/things/detail`;
  return pathname;
}
