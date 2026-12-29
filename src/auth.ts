import { Hono } from 'hono'
import type { Context, MiddlewareHandler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { loginPage } from './views'

import { passwordHashPattern, type AppEnv } from './environment'
const sessionCookie = 'hez_session'
const sessionSeconds = 60 * 60 * 24 * 7
const encoder = new TextEncoder()

function cookieOptions(c: Context<AppEnv>) {
  const url = new URL(c.env.publicOrigin ?? c.req.url)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  return { path: '/', httpOnly: true, sameSite: 'Lax', secure: url.protocol === 'https:' || !local } as const
}

async function digest(value: string) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)))
}

async function sessionHash(c: Context<AppEnv>) {
  const token = getCookie(c, sessionCookie)
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null
  return (await digest(token)).toHex()
}

async function hasSession(c: Context<AppEnv>) {
  const hash = await sessionHash(c)
  if (!hash) return false
  const session = await c.env.DB.prepare(
    'SELECT 1 FROM owner_sessions WHERE token_hash = ? AND expires_at > ?',
  ).bind(hash, Date.now()).first()
  return session !== null
}

export const requireOwner: MiddlewareHandler<AppEnv> = async (c, next) => {
  c.header('Cache-Control', 'no-store')
  if (!(await hasSession(c))) return c.redirect('/login', 302)
  await next()
}

export const sameOriginForm: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.req.header('Origin') !== (c.env.publicOrigin ?? new URL(c.req.url).origin)) return c.text('Invalid form origin.', 403)
  if (c.req.header('Content-Type')?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    return c.text('Unsupported form encoding.', 415)
  }
  await next()
}

const auth = new Hono<AppEnv>()

auth.get('/login', async (c) => {
  c.header('Cache-Control', 'no-store')
  if (await hasSession(c)) return c.redirect('/dashboard', 302)
  return c.html(loginPage())
})

auth.post('/login', sameOriginForm, bodyLimit({ maxSize: 4096 }), async (c) => {
  c.header('Cache-Control', 'no-store')
  const stored = c.env.OWNER_PASSWORD_HASH
  const expectedUsername = c.env.OWNER_USERNAME
  if (!expectedUsername || !passwordHashPattern.test(stored ?? '')) {
    return c.html(loginPage('Owner credentials have not been configured.'), 503)
  }
  const form = new URLSearchParams(await c.req.text())
  const username = form.get('username') ?? ''
  const password = form.get('password') ?? ''
  if (!username || username.length > 128 || !password || password.length > 256) {
    return c.html(loginPage('Check your username and password.'), 401)
  }

  const [salt, expectedHash] = stored.split(':')
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const [passwordHash, usernameHash, expectedUsernameHash] = await Promise.all([
    crypto.subtle.deriveBits({
      name: 'PBKDF2',
      salt: Uint8Array.fromHex(salt),
      iterations: 100_000,
      hash: 'SHA-256',
    }, key, 256),
    digest(username),
    digest(expectedUsername),
  ])
  const equal = c.env.compareBytes ?? crypto.subtle.timingSafeEqual.bind(crypto.subtle)
  const passwordMatches = equal(new Uint8Array(passwordHash), Uint8Array.fromHex(expectedHash))
  const usernameMatches = equal(usernameHash, expectedUsernameHash)
  if (!passwordMatches || !usernameMatches) return c.html(loginPage('Check your username and password.'), 401)

  const previousHash = await sessionHash(c)
  const token = crypto.getRandomValues(new Uint8Array(32)).toHex()
  const tokenHash = (await digest(token)).toHex()
  const now = Date.now()
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM owner_sessions WHERE expires_at <= ? OR token_hash = ?').bind(now, previousHash),
    c.env.DB.prepare('INSERT INTO owner_sessions (token_hash, expires_at) VALUES (?, ?)')
      .bind(tokenHash, now + sessionSeconds * 1000),
  ])
  setCookie(c, sessionCookie, token, { ...cookieOptions(c), maxAge: sessionSeconds })
  return c.redirect('/dashboard', 303)
})

auth.post('/logout', sameOriginForm, async (c) => {
  c.header('Cache-Control', 'no-store')
  const hash = await sessionHash(c)
  if (hash) await c.env.DB.prepare('DELETE FROM owner_sessions WHERE token_hash = ?').bind(hash).run()
  deleteCookie(c, sessionCookie, cookieOptions(c))
  return c.redirect('/login', 303)
})

export default auth
