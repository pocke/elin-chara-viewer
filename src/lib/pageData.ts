import './bundledData';
import { all, GameVersion, onVersionForgotten } from './db';
import { AbilityIndex, abilityIndex, CharaAbilityRef } from './models/ability';
import { Chara, CharaRow, CharaSchema } from './models/chara';
import { ElementAttacks, ElementRow, elementByAlias } from './models/element';
import { allFeats } from './models/feat';
import { JobRow, jobsByFeat } from './models/job';
import { RaceRow, racesByFeat } from './models/race';

export const charaIndexRows = (version: GameVersion): CharaRow[] =>
  all(version, 'charas', CharaSchema).filter(
    (row) => !Chara.isIgnoredCharaId(row.id)
  );

export interface CharaPageEntry {
  id: string;
  chara: Chara;
}

export const charaPageEntries = (version: GameVersion): CharaPageEntry[] =>
  charaIndexRows(version).flatMap((row) => {
    const chara = new Chara(version, row);
    const variants = chara.variants();
    const pageCharas = variants.length > 0 ? variants : [chara];
    return pageCharas.map((c) => ({ id: c.id, chara: c }));
  });

export const charaPageIds = (version: GameVersion): string[] =>
  charaPageEntries(version).map((entry) => entry.id);

export const charaDetailRow = (
  version: GameVersion,
  baseId: string
): CharaRow | undefined =>
  all(version, 'charas', CharaSchema).find((chara) => chara.id === baseId);

export const featIndexRows = (version: GameVersion): ElementRow[] =>
  allFeats(version).map((feat) => feat.row);

export interface FeatDetailRows {
  elementRow: ElementRow;
  raceRows: RaceRow[];
  jobRows: JobRow[];
  charaRows: CharaRow[];
}

// Cache: version -> featAlias -> CharaRow[]
const _charaRowsByFeatMap: Map<
  GameVersion,
  Map<string, CharaRow[]>
> = new Map();

onVersionForgotten((version) => {
  _charaRowsByFeatMap.delete(version);
});

const charaRowsByFeat = (version: GameVersion): Map<string, CharaRow[]> => {
  if (!_charaRowsByFeatMap.has(version)) {
    const featMap = new Map<string, CharaRow[]>();
    for (const row of charaIndexRows(version)) {
      const aliases = new Set(
        new Chara(version, row).feats().map((f) => f.element.alias)
      );
      for (const alias of aliases) {
        const rows = featMap.get(alias) ?? [];
        rows.push(row);
        featMap.set(alias, rows);
      }
    }
    _charaRowsByFeatMap.set(version, featMap);
  }
  return _charaRowsByFeatMap.get(version)!;
};

export const featDetailRows = (
  version: GameVersion,
  alias: string
): FeatDetailRows | undefined => {
  const element = elementByAlias(version, alias);
  if (!element) {
    return undefined;
  }

  return {
    elementRow: element.row,
    raceRows: racesByFeat(version, alias).map((race) => race.row),
    jobRows: jobsByFeat(version, alias).map((job) => job.row),
    charaRows: charaRowsByFeat(version).get(alias) ?? [],
  };
};

// Cache: version -> AbilityIndex
const _abilityIndexMap: Map<GameVersion, AbilityIndex> = new Map();

onVersionForgotten((version) => {
  _abilityIndexMap.delete(version);
});

const abilityIndexOf = (version: GameVersion): AbilityIndex => {
  if (!_abilityIndexMap.has(version)) {
    _abilityIndexMap.set(version, abilityIndex(version));
  }
  return _abilityIndexMap.get(version)!;
};

export const abilityIndexRows = (version: GameVersion): ElementRow[] =>
  abilityIndexOf(version).rows;

// A chara as it can cross from the server to the client: new Chara(version,
// row, variantElementAlias) builds it again.
export interface AbilityCharaRef {
  row: CharaRow;
  variantElementAlias: ElementAttacks | null;
}

export interface AbilityDetailRows {
  elementRow: ElementRow;
  normalCharas: AbilityCharaRef[];
  partyCharas: AbilityCharaRef[];
  refs: CharaAbilityRef[];
}

const toCharaRef = (chara: Chara): AbilityCharaRef => ({
  row: chara.row,
  variantElementAlias: chara.variantElementAlias,
});

export const abilityDetailRows = (
  version: GameVersion,
  alias: string
): AbilityDetailRows | undefined => {
  const index = abilityIndexOf(version);
  const elementRow = index.rows.find((row) => row.alias === alias);
  if (!elementRow) {
    return undefined;
  }

  const usage = index.usages.get(alias);
  return {
    elementRow,
    normalCharas: (usage?.normal ?? []).map(toCharaRef),
    partyCharas: (usage?.party ?? []).map(toCharaRef),
    refs: usage?.refs ?? [],
  };
};
