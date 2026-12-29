import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { sqlite } from '../../src/database/sqlite.ts'

export const applyMigration = (database, filename) =>
  database.exec(readFileSync(new URL(`../../migrations/${filename}`, import.meta.url), 'utf8'))

export function testDatabase(context) {
  const database = new DatabaseSync(':memory:')
  context.after(() => database.close())
  applyMigration(database, '0001_initial.sql')
  return { database, DB: sqlite(database) }
}
