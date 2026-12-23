import { z } from 'zod';

// Extract field names and numeric fields from Zod schema
export function extractSchemaInfo(schema: z.ZodObject<z.ZodRawShape>): {
  fields: string[];
  numericFields: Set<string>;
} {
  const shape = schema.shape;
  const fields: string[] = [];
  const numericFields = new Set<string>();

  for (const [key, fieldSchema] of Object.entries(shape)) {
    // Skip __meta field
    if (key === '__meta') continue;
    // Skip '***' field (separator in source data)
    if (key === '***') continue;

    fields.push(key);

    // Check if field is numeric (handles z.coerce.number() and z.coerce.number().optional())
    if (isNumericSchema(fieldSchema as z.ZodTypeAny)) {
      numericFields.add(key);
    }
  }

  return { fields, numericFields };
}

function isNumericSchema(schema: z.ZodTypeAny): boolean {
  // Access internal Zod structure to determine type
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const def = (schema as any)._zpiType ?? (schema as any)._def;
  if (!def) return false;

  const typeName = def.type ?? def.typeName;

  // Handle optional wrapper
  if (typeName === 'optional' || typeName === 'ZodOptional') {
    const inner = def.innerType ?? def.value;
    if (inner) return isNumericSchema(inner);
  }
  // Handle effects (z.coerce creates effects)
  if (typeName === 'effects' || typeName === 'ZodEffects') {
    const inner = def.schema ?? def.value;
    if (inner) return isNumericSchema(inner);
  }
  return typeName === 'number' || typeName === 'ZodNumber';
}
