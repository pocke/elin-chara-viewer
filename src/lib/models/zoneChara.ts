import { z } from 'zod';
import { all, GameVersion, hasTable } from '../db';

export const ZoneSchema = z.object({
  id: z.string(),
  name_JP: z.string(),
  name: z.string(),
  tag: z.string().optional(),
});

export type ZoneRow = z.infer<typeof ZoneSchema>;

export const ZoneCharaSchema = z.object({
  zone: z.string(),
  lv: z.coerce.number(),
  festival: z.coerce.number(),
  chara: z.string(),
});

export type ZoneCharaRow = z.infer<typeof ZoneCharaSchema>;

// A chara's placements in one (zone, floor, festival). Plain data so that the
// server page can pass it to the client component as props.
export interface ZonePlacement {
  zoneId: string;
  zoneName_JP: string;
  zoneName: string;
  lv: number;
  festival: boolean;
  count: number;
}

const isDebugZone = (zone: ZoneRow): boolean =>
  zone.id.startsWith('testroom') ||
  (zone.tag ?? '').split(',').includes('debug');

/**
 * Returns where the game's maps place the chara by default, or [] when the
 * version has no zoneCharas / zones table. Ordered by the zone's row order in
 * zones.csv, then floor, then normal before festival.
 */
export const zonePlacements = (
  version: GameVersion,
  baseId: string
): ZonePlacement[] => {
  if (!hasTable(version, 'zoneCharas') || !hasTable(version, 'zones')) {
    return [];
  }

  const zones = all(version, 'zones', ZoneSchema);
  const zoneIndex = new Map(zones.map((zone, index) => [zone.id, index]));
  const rows = all(version, 'zoneCharas', ZoneCharaSchema).filter(
    (row) => row.chara === baseId
  );

  const groups = new Map<string, ZonePlacement>();
  for (const row of rows) {
    const zone = zones[zoneIndex.get(row.zone) ?? -1];
    if (!zone || isDebugZone(zone)) {
      continue;
    }
    const festival = row.festival === 1;
    const key = `${row.zone}\t${row.lv}\t${festival}`;
    const group = groups.get(key);
    if (group) {
      group.count += 1;
    } else {
      groups.set(key, {
        zoneId: zone.id,
        zoneName_JP: zone.name_JP,
        zoneName: zone.name,
        lv: row.lv,
        festival,
        count: 1,
      });
    }
  }

  return [...groups.values()].sort(
    (a, b) =>
      zoneIndex.get(a.zoneId)! - zoneIndex.get(b.zoneId)! ||
      a.lv - b.lv ||
      Number(a.festival) - Number(b.festival)
  );
};

export const zonePlacementName = (
  placement: ZonePlacement,
  locale: string
): string => {
  switch (locale) {
    case 'ja':
      return placement.zoneName_JP;
    case 'en':
      return placement.zoneName;
    default:
      throw new Error(`Unsupported locale: ${locale}`);
  }
};

// Same wording as the game's Zone.TextLevel.
export const zoneFloorLabel = (
  labels: { zoneLevelB: string; zoneLevel: string },
  lv: number
): string =>
  lv < 0
    ? labels.zoneLevelB.replace('#1', String(-lv))
    : labels.zoneLevel.replace('#1', String(lv + 1));
