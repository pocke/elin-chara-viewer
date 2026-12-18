import { FeatModifierJson, registerVersionData } from './db';

import eaCharasContent from '../../db/EA 23.362 Patch 1/charas.csv';
import eaElementsContent from '../../db/EA 23.362 Patch 1/elements.csv';
import eaRacesContent from '../../db/EA 23.362 Patch 1/races.csv';
import eaJobsContent from '../../db/EA 23.362 Patch 1/jobs.csv';
import eaTacticsContent from '../../db/EA 23.362 Patch 1/tactics.csv';
import eaZoneCharasContent from '../../db/EA 23.362 Patch 1/zoneCharas.csv';
import eaZonesContent from '../../db/EA 23.362 Patch 1/zones.csv';

import nightlyCharasContent from '../../db/EA 23.365/charas.csv';
import nightlyElementsContent from '../../db/EA 23.365/elements.csv';
import nightlyRacesContent from '../../db/EA 23.365/races.csv';
import nightlyJobsContent from '../../db/EA 23.365/jobs.csv';
import nightlyTacticsContent from '../../db/EA 23.365/tactics.csv';
import nightlyZoneCharasContent from '../../db/EA 23.365/zoneCharas.csv';
import nightlyZonesContent from '../../db/EA 23.365/zones.csv';

import featModifierEaJson from '../generated/featModifier.ea.json';
import featModifierNightlyJson from '../generated/featModifier.nightly.json';

registerVersionData(
  'EA',
  {
    charas: eaCharasContent,
    elements: eaElementsContent,
    races: eaRacesContent,
    jobs: eaJobsContent,
    tactics: eaTacticsContent,
    zoneCharas: eaZoneCharasContent,
    zones: eaZonesContent,
  },
  featModifierEaJson as FeatModifierJson
);

registerVersionData(
  'Nightly',
  {
    charas: nightlyCharasContent,
    elements: nightlyElementsContent,
    races: nightlyRacesContent,
    jobs: nightlyJobsContent,
    tactics: nightlyTacticsContent,
    zoneCharas: nightlyZoneCharasContent,
    zones: nightlyZonesContent,
  },
  featModifierNightlyJson as FeatModifierJson
);
