// The blocks, the floors, the floor decorations and the map objects, which have
// recipes like things. The game makes each of them as a thing that refers to
// its row, so they have no row in things.csv. Only those that can be crafted are
// here.
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/ThingGen.cs
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/RecipeManager.cs
// https://github.com/Elin-Modding-Resources/Elin-Decompiled/blob/main/Elin/RecipeSource.cs

import { z } from 'zod';
import { all, GameVersion, hasTable } from '../db';
import { factoryOf, parseTileComponents } from '../thingRecipe';
import { Crafting, craftingOf } from './crafting';
import { byVersion, langGeneralText, thingById, withRawColumns } from './thing';

const TileColumnsSchema = z.object({
  id: z.string(),
  name_JP: z.string().default(''),
  name: z.string().default(''),
  detail_JP: z.string().default(''),
  detail: z.string().default(''),
  category: z.string().default(''),
  LV: z.coerce.number().default(0),
  defMat: z.string().default(''),
  factory: z.string().default(''),
  components: z.string().default(''),
  tag: z.string().default(''),
  // The thing that a block is made as; only blocks.csv has the column.
  idThing: z.string().default(''),
  raw: z.record(z.string(), z.string()),
});

const TileSchema = withRawColumns(TileColumnsSchema);

type TileRow = z.infer<typeof TileSchema>;

export interface Tile extends Crafting {
  // The recipe id, which shares its namespace with the thing ids.
  id: string;
  // The thing that the tile is made as.
  thingId: string;
  platform: boolean;
  row: TileRow;
}

const PLATFORM_FACTORY = 'factory_platform';

const rowsOf = (version: GameVersion, table: string): TileRow[] =>
  hasTable(version, table) ? all(version, table, TileSchema) : [];

const tagsOf = (row: TileRow): string[] => row.tag.split(',');

const tileMap = byVersion((version) => {
  const tiles = new Map<string, Tile>();
  const add = (
    row: TileRow,
    prefix: string,
    thingId: string,
    platform = false
  ) => {
    const id = `${prefix}${row.id}${platform ? '-b' : ''}`;
    const crafting = craftingOf(
      version,
      factoryOf(platform ? PLATFORM_FACTORY : row.factory),
      parseTileComponents(row.components)
    );
    if (!crafting || thingById(version, id)) return;
    tiles.set(id, { id, thingId, platform, row, ...crafting });
  };

  // In the order that the game registers the recipes in.
  for (const row of rowsOf(version, 'blocks')) add(row, 'b', row.idThing);
  const floors = rowsOf(version, 'floors');
  for (const row of floors) {
    if (!tagsOf(row).includes('noFloor')) add(row, 'f', 'floor');
  }
  for (const row of floors) {
    if (
      !tagsOf(row).includes('noBridge') &&
      !['', 'x'].includes(row.factory.split(',')[0])
    ) {
      add(row, 'f', 'platform', true);
    }
  }
  for (const row of rowsOf(version, 'decos')) add(row, 'd', 'deco');
  for (const row of rowsOf(version, 'objs')) add(row, 'o', 'obj');
  return tiles;
});

export const allTiles = (version: GameVersion): Tile[] => [
  ...tileMap(version).values(),
];

export const tileById = (version: GameVersion, id: string): Tile | undefined =>
  tileMap(version).get(id);

export const tileName = (
  version: GameVersion,
  { id, platform, row }: Tile,
  locale: string
): string => {
  const name = (locale === 'ja' ? row.name_JP : row.name) || id;
  const suffix = platform
    ? langGeneralText(version, 'recipeBridge', locale)
    : '';
  return suffix ? `${name} ${suffix}` : name;
};
