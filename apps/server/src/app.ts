import Fastify from 'fastify';
import { healthResponseSchema } from '@seminar/shared';
import { openDatabase } from './db/index.js';
import { registerCatalog } from './catalog.js';

export function buildApp(options: { databasePath: string; logger?: boolean }) {
  const database = openDatabase(options.databasePath);
  const app = Fastify({ logger: options.logger ?? false });
  app.addHook('onClose', async () => { database.sqlite.close(); });
  app.get('/api/health', async () => {
    database.sqlite.prepare('SELECT 1').get();
    return healthResponseSchema.parse({ status: 'ok' });
  });
  registerCatalog(app, database.sqlite);
  return app;
}
