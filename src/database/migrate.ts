import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { transaction } from './sqlite.ts'

export function migrate(db: DatabaseSync, directory: string) {
  db.exec('PRAGMA foreign_keys = ON')
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (filename TEXT PRIMARY KEY)')
  const applied = db.prepare('SELECT 1 FROM schema_migrations WHERE filename = ?')
  const record = db.prepare('INSERT INTO schema_migrations VALUES (?)')
  for (const file of readdirSync(directory).filter(name => name.endsWith('.sql')).sort()) {
    if (applied.get(file)) continue
    const sql = readFileSync(join(directory, file), 'utf8')
    transaction(db, () => {
      db.exec(sql)
      record.run(file)
    })
  }
}
