import { z } from 'zod';
import { normalizeId } from '../csvLoader';
import { all, GameVersion, hasTable } from '../db';
import { isTemplateThing } from './template';
import {
  byVersion,
  derivedThingsOf,
  MaterialSchema,
  materialName,
  thingById,
} from './thing';
import { listedZones, PlacementMaterial, ThingPlacement } from './zoneChara';

export const ZoneThingSchema = z.object({
  zone: z.string(),
  lv: z.coerce.number(),
  festival: z.coerce.number(),
  // Not resolved by the exporter, so it can be a template.
  thing: z.string().transform(normalizeId),
  // Empty for the standard material, or for a thing of a fixed material.
  material: z.string(),
  hidden: z.coerce.number(),
  count: z.coerce.number(),
});

// The game makes the first derived thing with a chance in place of a template,
// and nothing when there is none (SerializedCards.Restore and
// SpawnList.CreateMaster).
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/SerializedCards.cs
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/SpawnList.cs
const placedId = (version: GameVersion, id: string): string | undefined => {
  const derived = derivedThingsOf(version, id);
  return derived.length === 0
    ? id
    : derived.find(({ chance }) => chance > 0)?.id;
};

/**
 * false for a template and for a tile, which are never placed as they are. It
 * does not read the zone tables, so it can be asked before they are loaded.
 */
export const hasThingPlacementSection = (
  version: GameVersion,
  id: string
): boolean =>
  thingById(version, id) !== undefined && !isTemplateThing(version, id);

const hasTables = (version: GameVersion): boolean =>
  hasTable(version, 'zoneThings') && hasTable(version, 'zones');

const placedIdSet = byVersion((version) => {
  const zones = listedZones(version);
  const ids = new Set<string>();
  for (const row of all(version, 'zoneThings', ZoneThingSchema)) {
    if (!zones.has(row.zone)) continue;
    const id = placedId(version, row.thing);
    if (id !== undefined && hasThingPlacementSection(version, id)) {
      ids.add(id);
    }
  }
  return ids;
});

/**
 * The ids for which thingPlacements finds a placement, or null when the tables
 * are missing.
 */
export const placedThingIds = (
  version: GameVersion
): ReadonlySet<string> | null =>
  // Outside the cache, as the tables can be registered later.
  hasTables(version) ? placedIdSet(version) : null;

/** null when the tables are missing or the page has no placement section. */
export const thingPlacements = (
  version: GameVersion,
  id: string
): ThingPlacement[] | null => {
  if (!hasTables(version)) {
    return null;
  }
  const thing = thingById(version, id);
  if (!thing || !hasThingPlacementSection(version, id)) {
    return null;
  }

  const zones = listedZones(version);
  const materials = new Map(
    all(version, 'materials', MaterialSchema).map((row, order) => [
      row.alias,
      { row, order },
    ])
  );
  const materialOf = (alias: string): PlacementMaterial | null => {
    if (alias === '' || alias === thing.defMat) return null;
    const row = materials.get(alias)?.row;
    return {
      alias,
      name_JP: row ? materialName(row, 'ja') : alias,
      name: row ? materialName(row, 'en') : alias,
    };
  };
  // The standard one first, and those missing from materials.csv last.
  const materialOrder = (material: PlacementMaterial | null): number =>
    material ? (materials.get(material.alias)?.order ?? materials.size) : -1;

  const groups = new Map<string, ThingPlacement>();
  for (const row of all(version, 'zoneThings', ZoneThingSchema)) {
    const zone = zones.get(row.zone);
    if (!zone || placedId(version, row.thing) !== id) {
      continue;
    }
    const festival = row.festival === 1;
    const material = materialOf(row.material);
    const hidden = row.hidden === 1;
    const key = [row.zone, row.lv, festival, material?.alias, hidden].join(
      '\t'
    );
    const group = groups.get(key);
    if (group) {
      group.count += row.count;
    } else {
      groups.set(key, {
        zoneId: zone.zoneId,
        zoneName_JP: zone.zoneName_JP,
        zoneName: zone.zoneName,
        lv: row.lv,
        festival,
        material,
        hidden,
        count: row.count,
      });
    }
  }

  return [...groups.values()].sort(
    (a, b) =>
      zones.get(a.zoneId)!.order - zones.get(b.zoneId)!.order ||
      a.lv - b.lv ||
      Number(a.festival) - Number(b.festival) ||
      materialOrder(a.material) - materialOrder(b.material) ||
      Number(a.hidden) - Number(b.hidden)
  );
};
