import type { Database } from './database/types'

export type AppEnv = {
  Bindings: Omit<Env, 'DB'> & {
    DB: Database
    publicOrigin?: string
    compareBytes?: (left: Uint8Array, right: Uint8Array) => boolean
  }
}

export const passwordHashPattern = /^[0-9a-f]{32}:[0-9a-f]{64}$/
