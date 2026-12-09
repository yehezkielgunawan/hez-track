import { bindings, defineConfig } from 'cf/config'
import { loadEnv } from 'vite'
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export default defineConfig(({ mode }) => {
  const { D1_DATABASE_ID } = loadEnv(mode ?? 'production', '.', 'D1_DATABASE_ID')

  return {
    worker: {
      name: 'hez-track',
      compatibilityDate: '2026-12-03',
      entrypoint,
      domains: [{ hostname: 'hez-tracker.yehezgun.com', production: true, previews: false }],
      env: {
        DB: D1_DATABASE_ID ? bindings.d1({ id: D1_DATABASE_ID }) : bindings.d1(),
        OWNER_USERNAME: bindings.secret(),
        OWNER_PASSWORD_HASH: bindings.secret(),
      },
    },
  }
})
