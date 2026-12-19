// Generates src/catalog.data.ts from catalog/catalog.json (single source of truth,
// shared with the Python tools). Run automatically by `npm run build` / `npm test`.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = JSON.parse(readFileSync(join(root, 'catalog', 'catalog.json'), 'utf8'));
const out =
  '// AUTO-GENERATED from catalog/catalog.json by scripts/gen-catalog.mjs. Do not edit.\n' +
  "import type { CatalogData } from './types.js';\n\n" +
  'export const CATALOG_DATA: CatalogData = ' + JSON.stringify(json, null, 2) + ';\n';
writeFileSync(join(root, 'src', 'catalog.data.ts'), out);
console.log('catalog.data.ts written (' + json.denominations.length + ' denominations)');
