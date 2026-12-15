const SHARED_SQL_PARAM = 'q';
const LEGACY_SHARED_SQL_PARAM = 'sql';

const BASE64URL_PATTERN = /^[A-Za-z0-9_-]*$/;

export const encodeSharedSql = (sql: string): string => {
  const bytes = new TextEncoder().encode(sql);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

export const decodeSharedSql = (encoded: string): string | null => {
  if (!BASE64URL_PATTERN.test(encoded)) {
    return null;
  }
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      bytes
    );
  } catch {
    return null;
  }
};

export const readSharedSql = (params: {
  get(name: string): string | null;
}): string | null => {
  const encoded = params.get(SHARED_SQL_PARAM);
  if (encoded !== null) {
    return decodeSharedSql(encoded);
  }
  return params.get(LEGACY_SHARED_SQL_PARAM);
};

export const buildSharedSqlQuery = (sql: string): string =>
  `${SHARED_SQL_PARAM}=${encodeSharedSql(sql)}`;
