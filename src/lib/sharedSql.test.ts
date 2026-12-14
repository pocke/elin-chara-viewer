import { describe, it, expect } from 'vitest';
import {
  buildSharedSqlQuery,
  decodeSharedSql,
  encodeSharedSql,
  readSharedSql,
} from './sharedSql';

describe('encodeSharedSql / decodeSharedSql', () => {
  it.each([
    ["SELECT * FROM charas WHERE name LIKE '%dog%'"],
    ["SELECT * FROM charas WHERE name_JP LIKE '%剣%'"],
    ["SELECT '🐶' AS emoji, '𠮷' AS kanji"],
    ['SELECT 100 % 7, 1 + 2, 4 / 2, a = b'],
    ['\uFEFFSELECT 1'],
    [''],
  ])('round-trips %s', (sql) => {
    expect(decodeSharedSql(encodeSharedSql(sql))).toBe(sql);
  });

  it('produces only URL-safe characters', () => {
    const sql = "SELECT '%+/=?>>' || '剣🐶' FROM t WHERE x LIKE '%a%'";
    expect(encodeSharedSql(sql)).toMatch(/^[A-Za-z0-9_-]*$/);
  });

  it('encodes a very long SQL without throwing', () => {
    const sql = `SELECT ${"'あ%', ".repeat(100_000)}1`;
    expect(sql.length).toBeGreaterThan(300_000);
    let encoded = '';
    expect(() => {
      encoded = encodeSharedSql(sql);
    }).not.toThrow();
    expect(decodeSharedSql(encoded)).toBe(sql);
  });

  it.each([
    ['characters outside base64url', '!!!'],
    ['a length that atob rejects', 'A'],
    ['a length that atob rejects (5 characters)', 'AAAAA'],
    ['a space', 'UEVM RUN'],
    ['a standard base64 plus', 'Pj4+'],
    ['a standard base64 slash', 'Pz8/'],
    ['padding', `${encodeSharedSql('SELECT 1')}=`],
  ])('returns null for %s', (_label, encoded) => {
    expect(decodeSharedSql(encoded)).toBeNull();
  });

  it('returns null for base64url that decodes to invalid UTF-8', () => {
    // bytes 0xFF 0xFE 0xFD
    expect(decodeSharedSql('__79')).toBeNull();
  });
});

describe('buildSharedSqlQuery', () => {
  it('builds a query string without % that readSharedSql reads back', () => {
    const sql = "SELECT * FROM charas WHERE name LIKE '%剣%'";
    const query = buildSharedSqlQuery(sql);
    expect(query).not.toContain('%');
    expect(readSharedSql(new URLSearchParams(query))).toBe(sql);
  });
});

describe('readSharedSql', () => {
  it('decodes q', () => {
    const q = encodeSharedSql("SELECT '%'");
    expect(readSharedSql(new URLSearchParams({ q }))).toBe("SELECT '%'");
  });

  it('prefers q over sql', () => {
    const params = new URLSearchParams({
      q: encodeSharedSql('SELECT 1'),
      sql: 'SELECT 2',
    });
    expect(readSharedSql(params)).toBe('SELECT 1');
  });

  it('falls back to the legacy sql parameter', () => {
    expect(readSharedSql(new URLSearchParams({ sql: 'SELECT 2' }))).toBe(
      'SELECT 2'
    );
  });

  it('returns null when neither parameter exists', () => {
    expect(readSharedSql(new URLSearchParams())).toBeNull();
  });

  it('returns null when q is invalid, even if sql exists', () => {
    const params = new URLSearchParams({ q: '!!!', sql: 'SELECT 2' });
    expect(readSharedSql(params)).toBeNull();
  });
});
