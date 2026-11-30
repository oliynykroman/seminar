import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { z } from 'zod';

export const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));
config({ path: resolve(repositoryRoot, '.env'), quiet: true });

export function readConfig() {
  const env = z.object({
    HOST: z.string().min(1).default('127.0.0.1'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_PATH: z.string().min(1).default('./data/seminar.db'),
  }).parse(process.env);
  return { host: env.HOST, port: env.PORT, databasePath: resolve(repositoryRoot, env.DATABASE_PATH) };
}
