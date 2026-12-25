import './bundledData';
import { addVersionTables } from './db';

import eaZoneCharasContent from '../../db/EA 23.362 Patch 1/extra/zoneCharas.csv';
import eaZonesContent from '../../db/EA 23.362 Patch 1/zones.csv';

import nightlyZoneCharasContent from '../../db/EA 23.365/extra/zoneCharas.csv';
import nightlyZonesContent from '../../db/EA 23.365/zones.csv';

addVersionTables('EA', {
  zoneCharas: eaZoneCharasContent,
  zones: eaZonesContent,
});

addVersionTables('Nightly', {
  zoneCharas: nightlyZoneCharasContent,
  zones: nightlyZonesContent,
});
