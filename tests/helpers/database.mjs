import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

export const applyMigration = (database, filename) =>
  database.exec(readFileSync(new URL(`../../migrations/${filename}`, import.meta.url), 'utf8'))

export function testDatabase(context) {
  const database = new DatabaseSync(':memory:')
  context.after(() => database.close())
  applyMigration(database, '0001_initial.sql')
  const prepare = (sql) => {
    const statement = database.prepare(sql)
    const bind = (...args) => ({
      first: async () => statement.get(...args) ?? null,
      all: async () => ({ results: statement.all(...args).map((row) => ({ ...row })) }),
      run: async () => statement.run(...args),
    })
    return { ...bind(), bind }
  }
  return { database, DB: { prepare, batch: async (statements) => Promise.all(statements.map((statement) => statement.all())) } }
}
