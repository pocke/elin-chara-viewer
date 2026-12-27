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

// A chara's placements in one (zone, floor, festival).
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

export interface PlacementZone {
  zoneId: string;
  zoneName_JP: string;
  zoneName: string;
  // The row number in zones.csv.
  order: number;
}

// The zones that a placement can be listed in, by id.
export const listedZones = (version: GameVersion): Map<string, PlacementZone> =>
  new Map(
    all(version, 'zones', ZoneSchema).flatMap((zone, order) =>
      isDebugZone(zone)
        ? []
        : [
            [
              zone.id,
              {
                zoneId: zone.id,
                zoneName_JP: zone.name_JP,
                zoneName: zone.name,
                order,
              },
            ] as const,
          ]
    )
  );

export const zonePlacements = (
  version: GameVersion,
  baseId: string
): ZonePlacement[] | null => {
  if (!hasTable(version, 'zoneCharas') || !hasTable(version, 'zones')) {
    return null;
  }

  const zones = listedZones(version);
  const rows = all(version, 'zoneCharas', ZoneCharaSchema).filter(
    (row) => row.chara === baseId
  );

  const groups = new Map<string, ZonePlacement>();
  for (const row of rows) {
    const zone = zones.get(row.zone);
    if (!zone) {
      continue;
    }
    const festival = row.festival === 1;
    const key = `${row.zone}\t${row.lv}\t${festival}`;
    const group = groups.get(key);
    if (group) {
      group.count += 1;
    } else {
      groups.set(key, {
        zoneId: zone.zoneId,
        zoneName_JP: zone.zoneName_JP,
        zoneName: zone.zoneName,
        lv: row.lv,
        festival,
        count: 1,
      });
    }
  }

  return [...groups.values()].sort(
    (a, b) =>
      zones.get(a.zoneId)!.order - zones.get(b.zoneId)!.order ||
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

export interface PlacementMaterial {
  alias: string;
  name_JP: string;
  name: string;
}

// A thing's placements in one (zone, floor, festival, material, hidden).
export interface ThingPlacement extends ZonePlacement {
  // null for the standard material of the thing.
  material: PlacementMaterial | null;
  hidden: boolean;
}

export const zonePlacementLabel = (
  placement: ZonePlacement &
    Partial<Pick<ThingPlacement, 'material' | 'hidden'>>,
  locale: string,
  labels: {
    zoneLevelB: string;
    zoneLevel: string;
    festival: string;
    hidden: string;
  }
): string => {
  const { lv, festival, material, hidden, count } = placement;
  return [
    zonePlacementName(placement, locale),
    lv !== 0 && zoneFloorLabel(labels, lv),
    festival && `[${labels.festival}]`,
    material && `[${locale === 'ja' ? material.name_JP : material.name}]`,
    hidden && `[${labels.hidden}]`,
    count > 1 && `×${count}`,
  ]
    .filter(Boolean)
    .join(' ');
};
