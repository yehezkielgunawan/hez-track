import assert from 'node:assert/strict'
import { pbkdf2Sync } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { startServer } from '../dist/node/node.js'

const salt = Buffer.alloc(16)
const origin = 'https://analytics.example'
const credentials = {
  OWNER_USERNAME: 'owner',
  OWNER_PASSWORD_HASH: `${salt.toString('hex')}:${pbkdf2Sync('test', salt, 100000, 32, 'sha256').toString('hex')}`,
}

test('refuses missing credentials and invalid proxy origins', () => {
  assert.throws(() => startServer({}), /OWNER/)
  assert.throws(() => startServer({ ...credentials, PUBLIC_ORIGIN: 'https://host/path' }), /PUBLIC_ORIGIN/)
})

test('login, collection and dashboard survive a Node restart behind HTTPS', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'hez-runtime-'))
  const options = { ...credentials, DATABASE_PATH: join(dir, 'data.sqlite'), PUBLIC_ORIGIN: origin, PORT: '0' }
  let server
  let base
  async function start() {
    server = startServer(options)
    await once(server, 'listening')
    base = `http://127.0.0.1:${server.address().port}`
  }
  async function stop() {
    if (!server?.listening) return
    server.close()
    await once(server, 'close')
  }
  t.after(async () => {
    await stop()
    rmSync(dir, { recursive: true, force: true })
  })
  await start()
  let cookie = ''
  const request = (path, body, from = origin) => fetch(base + path, {
    method: body ? 'POST' : 'GET', redirect: 'manual',
    headers: { cookie, origin: from, 'x-forwarded-host': 'untrusted.example' }, body,
  })
  assert.equal((await request('/healthz')).status, 200)
  assert.equal((await request('/docs')).status, 404)
  assert.match(await (await request('/style.css')).text(), /\.btn/)
  const login = new URLSearchParams({ username: 'owner', password: 'test' })
  assert.equal((await request('/login', login, 'https://untrusted.example')).status, 403)
  assert.equal((await request('/login', new URLSearchParams({ username: 'owner', password: 'wrong' }))).status, 401)
  const response = await request('/login', login)
  assert.equal(response.status, 303)
  assert.match(response.headers.get('set-cookie'), /Secure/)
  cookie = response.headers.get('set-cookie').split(';')[0]
  const site = new URLSearchParams({ name: 'Shop', origin: 'https://shop.example' })
  const location = (await request('/sites', site)).headers.get('location')
  assert.match(location, /^\/dashboard\?site=/)
  assert.match((await request('/sites', site)).headers.get('location'), /duplicate-site/)
  const siteId = new URL(location, origin).searchParams.get('site')
  for (const type of ['pageview', 'event']) {
    const payload = JSON.stringify({ siteId, type, path: '/pricing', name: 'signup' })
    assert.equal((await request('/api/collect', payload, 'https://shop.example')).status, 204)
  }
  await stop()
  await start()
  const html = await (await request(location)).text()
  assert.ok(html.includes(`${origin}/tracker.js`))
  assert.match(html, /\/pricing/)
  assert.match(html, /signup/)
  assert.equal((await request('/logout', new URLSearchParams())).status, 303)
  assert.equal((await request('/dashboard')).headers.get('location'), '/login')
})
