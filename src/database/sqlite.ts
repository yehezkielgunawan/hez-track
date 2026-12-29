import type { DatabaseSync, StatementSync } from 'node:sqlite'
import type { Database, Statement, Value } from './types'

class Query implements Statement {
  readonly statement: StatementSync
  readonly values: Value[]

  constructor(statement: StatementSync, values: Value[] = []) {
    this.statement = statement
    this.values = values
  }

  bind(...values: Value[]) {
    return new Query(this.statement, values)
  }

  async first<T>() {
    return (this.statement.get(...this.values) as T | undefined) ?? null
  }

  execute<T>() {
    return { results: this.statement.all(...this.values).map(row => ({ ...row }) as T) }
  }

  async all<T>() {
    return this.execute<T>()
  }

  async run() {
    const { changes } = this.statement.run(...this.values)
    return { meta: { changes: Number(changes) } }
  }
}

// Do not yield between statements: other requests share this connection.
export function transaction<T>(db: DatabaseSync, work: () => T): T {
  db.exec('BEGIN')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    throw error
  }
}

export function sqlite(db: DatabaseSync): Database {
  return {
    prepare: sql => new Query(db.prepare(sql)),
    async batch(statements: Query[]) {
      return transaction(db, () => statements.map(query => query.execute()))
    },
  }
}
