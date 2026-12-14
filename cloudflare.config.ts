import { bindings, defineConfig } from 'cf/config'
import { loadEnv } from 'vite'
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export default defineConfig(({ mode }) => {
  const { D1_DATABASE_ID, WORKER_HOSTNAME, WORKER_LEGACY_HOSTNAME, PUBLIC_SITE_ENABLED } = loadEnv(
    mode ?? 'production', '.', ['D1_DATABASE_ID', 'WORKER_HOSTNAME', 'WORKER_LEGACY_HOSTNAME', 'PUBLIC_SITE_ENABLED'],
  )
  const hostnames = [...new Set(
    [WORKER_HOSTNAME, WORKER_LEGACY_HOSTNAME]
      .map((hostname) => hostname?.trim().toLowerCase() ?? '')
      .filter(Boolean),
  )]

  return {
    worker: {
      name: 'hez-track',
      compatibilityDate: '2026-12-03',
      entrypoint,
      ...(hostnames.length > 0 && {
        domains: hostnames.map((hostname) => ({ hostname, production: true, previews: false })),
      }),
      env: {
        PUBLIC_SITE_ENABLED: bindings.text(PUBLIC_SITE_ENABLED === 'true' ? 'true' : 'false'),
        DB: D1_DATABASE_ID ? bindings.d1({ id: D1_DATABASE_ID }) : bindings.d1(),
        OWNER_USERNAME: bindings.secret(),
        OWNER_PASSWORD_HASH: bindings.secret(),
      },
    },
  }
})
