import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkCatalog, isCatalogFile, newest, type Catalog } from '../src/catalog';

/** Read merchants/catalog.json, made on the "Manage merchants" page. A bad copy is skipped with a warning. */
export function importCatalog(root: string): Catalog {
  const dir = resolve(root, 'merchants');
  const found: Catalog[] = [];
  for (const file of existsSync(dir) ? readdirSync(dir).filter(isCatalogFile) : []) {
    try {
      found.push(checkCatalog(JSON.parse(readFileSync(resolve(dir, file), 'utf8'))));
    } catch (e) {
      const why = `merchants/${file} was skipped: it ${e instanceof SyntaxError ? 'is not a list of changes' : (e as Error).message}`;
      console.warn(process.env.GITHUB_ACTIONS ? `::warning::${why}` : why);
    }
  }
  const catalog = newest(found);
  writeFileSync(resolve(root, 'public/catalog.json'), JSON.stringify(catalog));
  return catalog;
}
