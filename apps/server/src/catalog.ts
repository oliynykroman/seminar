import type { FastifyInstance } from 'fastify';
import type Database from 'better-sqlite3';
import { z } from 'zod';
import { categoriesResponseSchema, cheatsheetsResponseSchema, cheatsheetResponseSchema } from '@seminar/shared';

const slugSchema = z.string().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const querySchema = z.object({
  q: z.string().trim().max(200).optional(),
  category: slugSchema.optional(),
});
type CatalogRow = {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  updatedAt: number;
};
const selectPublished = `
  SELECT s.id, s.title, s.slug, s.summary, s.content, s.category_id AS categoryId,
    c.name AS categoryName, c.slug AS categorySlug, s.updated_at AS updatedAt
  FROM cheatsheets s JOIN categories c ON c.id = s.category_id
  WHERE s.published = 1
`;

export function registerCatalog(app: FastifyInstance, sqlite: Database.Database) {
  app.get('/api/categories', async () => {
    const categories = sqlite.prepare(`
      SELECT c.id, c.name, c.slug FROM categories c
      WHERE EXISTS (SELECT 1 FROM cheatsheets s WHERE s.category_id = c.id AND s.published = 1)
      ORDER BY c.name
    `).all();
    return categoriesResponseSchema.parse({ categories });
  });

  app.get('/api/cheatsheets', async (request, reply) => {
    const query = querySchema.safeParse(request.query);
    if (!query.success) return reply.code(400).send({ error: 'Некоректні параметри пошуку' });
    // SQLite's default LOWER/NOCASE only cover ASCII. The small MVP catalog is
    // searched in JavaScript so Ukrainian case folding works without extensions.
    const needle = query.data.q?.toLocaleLowerCase('uk-UA') ?? '';
    const rows = sqlite.prepare(`${selectPublished} ORDER BY s.updated_at DESC, s.id DESC`).all() as CatalogRow[];
    const cheatsheets = rows
      .filter((row) => !query.data.category || row.categorySlug === query.data.category)
      .filter((row) => !needle || `${row.title} ${row.summary} ${row.content}`.toLocaleLowerCase('uk-UA').includes(needle))
      .map((row) => ({
        id: row.id, title: row.title, slug: row.slug, summary: row.summary,
        categoryId: row.categoryId, categoryName: row.categoryName, categorySlug: row.categorySlug,
        updatedAt: new Date(row.updatedAt * 1000).toISOString(),
      }));
    return cheatsheetsResponseSchema.parse({ cheatsheets });
  });

  app.get<{ Params: { slug: string } }>('/api/cheatsheets/:slug', async (request, reply) => {
    const slug = slugSchema.safeParse(request.params.slug);
    if (!slug.success) return reply.code(400).send({ error: 'Некоректна адреса шпаргалки' });
    const row = sqlite.prepare(`${selectPublished} AND s.slug = ?`).get(slug.data) as CatalogRow | undefined;
    if (!row) return reply.code(404).send({ error: 'Шпаргалку не знайдено' });
    return cheatsheetResponseSchema.parse({ cheatsheet: { ...row, updatedAt: new Date(row.updatedAt * 1000).toISOString() } });
  });
}
