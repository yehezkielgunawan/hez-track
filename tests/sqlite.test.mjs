import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { testDatabase } from './helpers/database.mjs'

test('SQLite reports duplicate writes and rolls back failed batches', async t => {
  const { DB } = testDatabase(t)
  const insert = DB.prepare('INSERT INTO owner_sessions VALUES (?, ?)')
  assert.deepEqual((await insert.bind('first', 100).run()).meta, { changes: 1 })
  assert.equal((await DB.prepare("INSERT OR IGNORE INTO owner_sessions VALUES ('first', 100)").run()).meta.changes, 0)
  await assert.rejects(DB.batch([insert.bind('second', 100), insert.bind('first', 100)]), /UNIQUE/)
  assert.equal(await DB.prepare("SELECT * FROM owner_sessions WHERE token_hash='second'").first(), null)
})

test('ordered migrations persist across restarts and failed upgrades can be retried', async t => {
  const { migrate } = await import('../src/database/migrate.ts')
  const dir = mkdtempSync(join(tmpdir(), 'hez-track-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'test.db')
  let db = new DatabaseSync(path)
  writeFileSync(join(dir, '001.sql'), 'CREATE TABLE demo(id INTEGER);')
  migrate(db, dir)
  db.exec('INSERT INTO demo VALUES (42)')
  db.close()
  db = new DatabaseSync(path)
  t.after(() => db.close())
  const upgrade = join(dir, '002.sql')
  writeFileSync(upgrade, 'ALTER TABLE demo ADD COLUMN name TEXT; INVALID SQL;')
  assert.throws(() => migrate(db, dir), /syntax error/)
  writeFileSync(upgrade, 'ALTER TABLE demo ADD COLUMN name TEXT;')
  migrate(db, dir)
  migrate(db, dir)
  assert.deepEqual({ ...db.prepare('SELECT * FROM demo').get() }, { id: 42, name: null })
})
