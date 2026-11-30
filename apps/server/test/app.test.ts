import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { healthResponseSchema } from '@seminar/shared';
import { buildApp } from '../src/app.js';
import { openDatabase } from '../src/db/index.js';

test('health endpoint returns the shared contract with a migrated database', async () => {
  const app = buildApp({ databasePath: ':memory:' });
  try {
    const response = await app.inject({ method: 'GET', url: '/api/health' });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(healthResponseSchema.parse(response.json()), { status: 'ok' });
    assert.equal((await app.inject('/api/missing')).statusCode, 404);
  } finally {
    await app.close();
  }
});

test('migrations are repeatable and preserve persisted data', () => {
  const directory = mkdtempSync(join(tmpdir(), 'seminar-'));
  try {
    const path = join(directory, 'nested', 'test.db');
    const first = openDatabase(path);
    try {
      first.sqlite.prepare('INSERT INTO app_metadata (key, value, updated_at) VALUES (?, ?, ?)')
        .run('test', 'persisted', 0);
    } finally { first.sqlite.close(); }
    const second = openDatabase(path);
    try {
      assert.deepEqual(second.sqlite.prepare('SELECT value FROM app_metadata WHERE key = ?').get('test'), { value: 'persisted' });
      assert.equal(second.sqlite.pragma('foreign_keys', { simple: true }), 1);
    } finally { second.sqlite.close(); }
  } finally { rmSync(directory, { recursive: true, force: true }); }
});
