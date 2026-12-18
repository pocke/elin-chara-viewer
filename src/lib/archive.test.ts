import { describe, expect, it } from 'vitest';
import { optionalTablesOf } from './archive';

describe('optionalTablesOf', () => {
  it('returns both tables when the version has both', () => {
    expect(optionalTablesOf(['charas', 'zones', 'zoneCharas'])).toEqual([
      'zoneCharas',
      'zones',
    ]);
  });

  it('returns nothing when either table is missing', () => {
    expect(optionalTablesOf(['charas', 'zones'])).toEqual([]);
    expect(optionalTablesOf(['charas', 'zoneCharas'])).toEqual([]);
    expect(optionalTablesOf(['charas'])).toEqual([]);
  });
});
