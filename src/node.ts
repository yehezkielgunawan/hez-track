import { timingSafeEqual } from 'node:crypto'
import { env } from 'node:process'
import { DatabaseSync } from 'node:sqlite'
import { serve } from '@hono/node-server'
import { migrate } from './database/migrate'
import { sqlite } from './database/sqlite'
import { passwordHashPattern, type AppEnv } from './environment'
import app from './app'

export function startServer(config: NodeJS.ProcessEnv) {
  const { OWNER_USERNAME, OWNER_PASSWORD_HASH, DATABASE_PATH, PUBLIC_ORIGIN } = config
  if (!OWNER_USERNAME?.trim() || OWNER_USERNAME.length > 128 ||
      !OWNER_PASSWORD_HASH || !passwordHashPattern.test(OWNER_PASSWORD_HASH)) {
    throw new Error('Set OWNER_USERNAME and a valid OWNER_PASSWORD_HASH')
  }
  const publicOrigin = PUBLIC_ORIGIN || undefined
  if (publicOrigin && (!publicOrigin.startsWith('https://') || URL.parse(publicOrigin)?.origin !== publicOrigin)) {
    throw new Error('PUBLIC_ORIGIN must be an HTTPS origin without a trailing slash')
  }
  if (!DATABASE_PATH) throw new Error('Set DATABASE_PATH to a writable SQLite file')
  const port = Number(config.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT')

  const db = new DatabaseSync(DATABASE_PATH)
  try {
    migrate(db, 'migrations')
    const bindings: AppEnv['Bindings'] = {
      DB: sqlite(db), OWNER_USERNAME, OWNER_PASSWORD_HASH,
      PUBLIC_SITE_ENABLED: config.PUBLIC_SITE_ENABLED === 'true' ? 'true' : 'false',
      publicOrigin, compareBytes: timingSafeEqual,
    }
    const server = serve({
      port,
      fetch(request) {
        if (new URL(request.url).pathname === '/healthz') return new Response('ok')
        return app.fetch(request, bindings)
      },
    })
    server.once('close', () => db.close())
    return server
  } catch (error) {
    db.close()
    throw error
  }
}

if (import.meta.main) {
  const server = startServer(env)
  process.once('SIGTERM', () => server.close())
  process.once('SIGINT', () => server.close())
}
