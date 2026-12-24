import { GameVersion } from '../db';
import { byVersion, derivedThingsOf } from './thing';
import { allTiles } from './tile';

const tileThingIds = byVersion(
  (version) => new Set(allTiles(version).map(({ thingId }) => thingId))
);

export const isTemplateThing = (version: GameVersion, id: string): boolean =>
  derivedThingsOf(version, id).length > 0 || tileThingIds(version).has(id);
