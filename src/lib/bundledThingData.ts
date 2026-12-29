import './bundledData';
import { addVersionTables } from './db';

import eaBlocksContent from '../../db/EA 23.362 Patch 1/blocks.csv';
import eaCategoriesContent from '../../db/EA 23.362 Patch 1/categories.csv';
import eaDecosContent from '../../db/EA 23.362 Patch 1/decos.csv';
import eaFloorsContent from '../../db/EA 23.362 Patch 1/floors.csv';
import eaLangGeneralContent from '../../db/EA 23.362 Patch 1/langGeneral.csv';
import eaMaterialsContent from '../../db/EA 23.362 Patch 1/materials.csv';
import eaObjsContent from '../../db/EA 23.362 Patch 1/objs.csv';
import eaRecipesContent from '../../db/EA 23.362 Patch 1/recipes.csv';
import eaThingsContent from '../../db/EA 23.362 Patch 1/things.csv';
import eaZoneThingsContent from '../../db/EA 23.362 Patch 1/extra/zoneThings.csv';
import eaZonesContent from '../../db/EA 23.362 Patch 1/zones.csv';

import nightlyBlocksContent from '../../db/EA 23.365/blocks.csv';
import nightlyCategoriesContent from '../../db/EA 23.365/categories.csv';
import nightlyDecosContent from '../../db/EA 23.365/decos.csv';
import nightlyFloorsContent from '../../db/EA 23.365/floors.csv';
import nightlyLangGeneralContent from '../../db/EA 23.365/langGeneral.csv';
import nightlyMaterialsContent from '../../db/EA 23.365/materials.csv';
import nightlyObjsContent from '../../db/EA 23.365/objs.csv';
import nightlyRecipesContent from '../../db/EA 23.365/recipes.csv';
import nightlyThingsContent from '../../db/EA 23.365/things.csv';
import nightlyZoneThingsContent from '../../db/EA 23.365/extra/zoneThings.csv';
import nightlyZonesContent from '../../db/EA 23.365/zones.csv';

addVersionTables('EA', {
  things: eaThingsContent,
  categories: eaCategoriesContent,
  materials: eaMaterialsContent,
  langGeneral: eaLangGeneralContent,
  recipes: eaRecipesContent,
  blocks: eaBlocksContent,
  floors: eaFloorsContent,
  decos: eaDecosContent,
  objs: eaObjsContent,
  zoneThings: eaZoneThingsContent,
  zones: eaZonesContent,
});

addVersionTables('Nightly', {
  things: nightlyThingsContent,
  categories: nightlyCategoriesContent,
  materials: nightlyMaterialsContent,
  langGeneral: nightlyLangGeneralContent,
  recipes: nightlyRecipesContent,
  blocks: nightlyBlocksContent,
  floors: nightlyFloorsContent,
  decos: nightlyDecosContent,
  objs: nightlyObjsContent,
  zoneThings: nightlyZoneThingsContent,
  zones: nightlyZonesContent,
});
