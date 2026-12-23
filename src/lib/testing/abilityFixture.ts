import { all, registerVersionData, type GameVersion } from '../db';
import { Ability } from '../models/ability';
import { ElementSchema } from '../models/element';
import { toCsv } from './csv';

const COLUMNS = [
  'id',
  'alias',
  'name_JP',
  'name',
  'altname_JP',
  'altname',
  'aliasParent',
  'aliasRef',
  'parentFactor',
  'lvFactor',
  'encFactor',
  'mtp',
  'LV',
  'chance',
  'value',
  'sort',
  'eleP',
  'cooldown',
  'charge',
  'radius',
  'max',
  'partySkill',
  'group',
  'category',
  'abilityType',
  'cost',
  'geneSlot',
  'tag',
  'detail_JP',
  'detail',
] as const;

// Spells and abilities of two attributes and two parent attributes, one
// ability that no gene can carry (ActRide), one that only the mani gene
// carries (ActMani) and one that has neither attribute nor parent (ActPlain).
export function registerAbilityFixture(version: GameVersion): Ability[] {
  registerVersionData(
    version,
    {
      elements: toCsv(COLUMNS, [
        {
          id: '910',
          alias: 'eleFire',
          name_JP: '火',
          name: 'Fire',
          altname_JP: '炎,火,炎',
          altname: 'Flame,Fire,Flame',
        },
        {
          id: '911',
          alias: 'eleCold',
          name_JP: '冷気',
          name: 'Cold',
          altname_JP: '冷気,冷気,冷気',
          altname: 'Cold,Cold,Cold',
        },
        { id: '70', alias: 'MAG', name_JP: '魔力', name: 'Magic' },
        { id: '71', alias: 'WIL', name_JP: '意志', name: 'Will' },
        {
          id: '50200',
          alias: 'SpMeteor',
          name_JP: 'メテオ',
          name: 'Meteor',
          aliasParent: 'MAG',
          aliasRef: 'eleFire',
          group: 'SPELL',
          category: 'ability',
          cost: '40',
          geneSlot: '2',
          detail_JP: '隕石を降らせる',
          detail: 'Drops a meteor',
        },
        {
          id: '50201',
          alias: 'SpIce',
          name_JP: 'アイス',
          name: 'Ice',
          aliasParent: 'MAG',
          aliasRef: 'eleCold',
          group: 'SPELL',
          category: 'ability',
          cost: '20',
          geneSlot: '1',
        },
        {
          id: '50300',
          alias: 'ActCharge',
          name_JP: '突進',
          name: 'Charge',
          aliasParent: 'WIL',
          group: 'ABILITY',
          category: 'ability',
          abilityType: 'attack',
          cost: '5',
          geneSlot: '3',
        },
        {
          id: '50301',
          alias: 'ActRide',
          name_JP: '騎乗',
          name: 'Ride',
          group: 'ABILITY',
          category: 'ability',
          geneSlot: '1',
        },
        {
          id: '50302',
          alias: 'ActMani',
          name_JP: 'マニ',
          name: 'Mani',
          aliasParent: 'WIL',
          group: 'ABILITY',
          abilityType: 'attack',
          tag: 'gene_mani',
          geneSlot: '-1',
        },
        {
          id: '50303',
          alias: 'ActPlain',
          name_JP: '素',
          name: 'Plain',
          group: 'ABILITY',
          abilityType: 'attack',
          geneSlot: '-1',
        },
      ]),
    },
    {}
  );

  const aliases = [
    'SpMeteor',
    'SpIce',
    'ActCharge',
    'ActRide',
    'ActMani',
    'ActPlain',
  ];
  const rows = all(version, 'elements', ElementSchema);
  return aliases.map((alias) => {
    const row = rows.find((r) => r.alias === alias);
    if (!row) throw new Error(`Fixture row not found: ${alias}`);
    return new Ability(version, row);
  });
}
