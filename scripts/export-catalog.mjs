import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const require = createRequire(new URL('../apps/server/package.json', import.meta.url));
const Database = require('better-sqlite3');
require('dotenv').config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
const root = fileURLToPath(new URL('../', import.meta.url));
const database = new Database(resolve(root, process.env.DATABASE_PATH || 'data/seminar.db'), { readonly: true });
try {
  const cheatsheets = database.prepare(`
    SELECT s.id, s.title, s.slug, s.summary, s.content, s.category_id AS categoryId,
      c.name AS categoryName, c.slug AS categorySlug, s.updated_at AS updatedAt
    FROM cheatsheets s JOIN categories c ON c.id = s.category_id
    WHERE s.published = 1 ORDER BY s.updated_at DESC, s.id DESC
  `).all().map((row) => ({ ...row, updatedAt: new Date(row.updatedAt * 1000).toISOString() }));
  const categories = database.prepare(`
    SELECT c.id, c.name, c.slug FROM categories c
    WHERE EXISTS (SELECT 1 FROM cheatsheets s WHERE s.category_id = c.id AND s.published = 1)
    ORDER BY c.name
  `).all();
  const directory = resolve(root, 'apps/client/public');
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, 'catalog.json'), JSON.stringify({ categories, cheatsheets }));
  console.log(`Exported ${cheatsheets.length} published materials for GitHub Pages.`);
} finally {
  database.close();
}
