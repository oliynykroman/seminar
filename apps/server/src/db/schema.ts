import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Infrastructure only; catalog tables arrive in a separate PR.
export const appMetadata = sqliteTable('app_metadata', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});
