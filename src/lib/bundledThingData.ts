import './bundledData';
import { addVersionTables } from './db';

import eaCategoriesContent from '../../db/EA 23.362 Patch 1/categories.csv';
import eaMaterialsContent from '../../db/EA 23.362 Patch 1/materials.csv';
import eaThingsContent from '../../db/EA 23.362 Patch 1/things.csv';

import nightlyCategoriesContent from '../../db/EA 23.365/categories.csv';
import nightlyMaterialsContent from '../../db/EA 23.365/materials.csv';
import nightlyThingsContent from '../../db/EA 23.365/things.csv';

addVersionTables('EA', {
  things: eaThingsContent,
  categories: eaCategoriesContent,
  materials: eaMaterialsContent,
});

addVersionTables('Nightly', {
  things: nightlyThingsContent,
  categories: nightlyCategoriesContent,
  materials: nightlyMaterialsContent,
});
