import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { extractSchemaInfo } from './schemaInfo';

describe('extractSchemaInfo', () => {
  const schema = z.object({
    __meta: z.object({ defaultSortKey: z.number() }),
    '***': z.string().optional(),
    text: z.string(),
    plain: z.number(),
    coerced: z.coerce.number(),
    optionalNumber: z.coerce.number().optional(),
    withDefault: z.coerce.number().default(-1),
    textWithDefault: z.string().default(''),
  });

  const info = extractSchemaInfo(schema);

  it('lists the columns without __meta and the *** separator', () => {
    expect(info.fields).toEqual([
      'text',
      'plain',
      'coerced',
      'optionalNumber',
      'withDefault',
      'textWithDefault',
    ]);
  });

  it('treats number columns as numeric whatever wraps them', () => {
    expect([...info.numericFields].sort()).toEqual([
      'coerced',
      'optionalNumber',
      'plain',
      'withDefault',
    ]);
  });
});
