import { parse } from 'csv-parse/sync';
import { z } from 'zod';

// NOTE: piranha's id is "fish_ piranha" including a space.
// Remove the space to avoid issues appearing a space in a URL component.
export const normalizeId = (id: string): string => id.replace(' ', '');

export function loadCsv<T>(content: string, schema: z.ZodType<T>) {
  const parsed = parse(content, {
    columns: true,
    // The oldest archived exports start with a BOM, which would otherwise end
    // up in the first column's name.
    bom: true,
  }).map((row: unknown, index) => {
    const r = row as Record<string, string>;
    const ret: Record<string, unknown> = {
      ...r,
      __meta: { defaultSortKey: index },
    };

    if (r.id) {
      ret.id = normalizeId(r.id);
    }
    return ret;
  });
  return schema.array().parse(parsed);
}
