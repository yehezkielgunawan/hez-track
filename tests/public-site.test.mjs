import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'
import { resolveDashboardRange } from '../src/date-range.ts'
import { applyMigration, testDatabase } from './helpers/database.mjs'

// Load JSX and inline assets without starting a listener or using local credentials.
const vite = await createServer({
  configFile: false,
  envDir: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())
const { default: app } = await vite.ssrLoadModule('/src/index.ts')
const enabled = { PUBLIC_SITE_ENABLED: 'true' }
const analyticsGuides = ['/docs/dashboard', '/docs/traffic-sources', '/docs/privacy']
const guides = ['/docs/deployment', '/docs/docker', '/docs/quick-start', '/docs/events', '/docs/troubleshooting', ...analyticsGuides]

test('collection persists sanitized arrivals without reclassifying existing or legacy data', async (context) => {
  const { database, DB } = testDatabase(context)
  const site = '6e36e116-3cf1-4b95-9856-5d42a2ed3760'
  const origin = 'https://shop.example'
  database.prepare('INSERT INTO sites (id, name, origin) VALUES (?, ?, ?)').run(site, 'Shop', origin)
  const oldInsert = database.prepare(
    "INSERT INTO tracking_events (site_id, kind, path, occurred_at) VALUES (?, 'pageview', ?, 1)",
  )
  oldInsert.run(site, '/before')
  applyMigration(database, '0002_traffic_attribution.sql')
  oldInsert.run(site, '/previous-worker')
  const collect = (fields, sender = origin) => app.request('/api/collect', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain', Origin: sender },
    body: JSON.stringify({ siteId: site, path: '/', type: 'pageview', ...fields }),
  }, { DB })
  assert.equal((await collect({}, 'https://wrong.example')).status, 403)
  assert.equal((await collect({ path: '/old-client' })).status, 204)
  assert.equal((await collect({ path: '/internal', entry: false, utm_source: 'ignored' })).status, 204)
  assert.equal((await collect({ entry: true, referrerDomain: 'github.com', utm_campaign: 'launch' })).status, 204)
  assert.equal((await collect({ path: '/same-host', entry: true, referrerDomain: 'SHOP.example.' })).status, 204)
  const rows = database.prepare('SELECT path, is_entry, referrer_domain, utm_campaign FROM tracking_events ORDER BY id').all()
  assert.deepEqual(rows.map((row) => Object.values(row)), [
    ['/before', null, null, null], ['/previous-worker', null, null, null], ['/old-client', null, null, null],
    ['/internal', 0, null, null], ['/', 1, 'github.com', 'launch'], ['/same-host', 0, null, null],
  ])
})

test('the authenticated dashboard renders analytics and switches chart metrics within a site and date range', async (context) => {
  const { database, DB } = testDatabase(context)
  applyMigration(database, '0002_traffic_attribution.sql')
  const token = 'ab'.repeat(32)
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))).toHex()
  database.prepare('INSERT INTO owner_sessions VALUES (?, ?)').run(hash, Date.now() + 60_000)
  database.exec("INSERT INTO sites VALUES ('shop', 'Shop', 'https://shop.example'), ('other', 'Other', 'https://other.example')")
  const capture = database.prepare(`INSERT INTO tracking_events
    (site_id, kind, path, name, occurred_at, is_entry, referrer_domain, utm_campaign) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  const timestamp = Date.UTC(2026, 11, 1)
  const longPath = '/' + 'example'.repeat(50) + '<end>'
  capture.run('shop', 'pageview', longPath, null, timestamp, 1, 'github.com', 'launch')
  capture.run('shop', 'pageview', '/legacy', null, timestamp, null, null, null)
  capture.run('shop', 'event', '/', 'signup', timestamp, null, null, null)
  capture.run('other', 'pageview', '/only-on-other-site', null, timestamp, 1, 'other.example', null)

  const request = (query) => app.request(`/dashboard?${query}`, {
    headers: { Cookie: `hez_session=${token}` },
  }, { DB })
  const response = await request('site=shop&from=2026-12-01&to=2026-12-02&metric=events')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-security-policy'), /style-src 'self'/)
  const html = await response.text()
  for (const heading of ['Traffic overview', 'Top sources', 'Traffic channels', 'Top pages', 'Custom events', 'Campaigns']) {
    assert.ok(html.includes(`>${heading}<`), heading)
  }
  assert.match(html, /aria-current="true"[^>]*>Events</)
  assert.match(html, /aria-label="Events over time"/)
  assert.match(html, /href="\/dashboard\?site=shop&amp;from=2026-12-01&amp;to=2026-12-02"/)
  assert.match(html, /name="metric" value="events"/)
  assert.match(html, /Show exact values/)
  assert.match(html, /github\.com/)
  assert.match(html, /launch/)
  assert.match(html, /signup/)
  assert.match(html, /1 page view without attribution/)
  assert.ok(html.includes(`${longPath.split('<')[0]}&lt;end&gt;`))
  assert.doesNotMatch(html, /only-on-other-site| style=/)

  const empty = await request('site=shop&from=2026-12-03&to=2026-12-03')
  const emptyHtml = await empty.text()
  assert.match(emptyHtml, /No arrivals recorded in this date range/)
  assert.ok(emptyHtml.indexOf('>Install tracker<') < emptyHtml.indexOf('>Traffic overview<'))
  const invalid = await request('site=shop&range=invalid')
  assert.equal(invalid.status, 400)
  assert.doesNotMatch(await invalid.text(), /Traffic overview/)
})

test('only an explicit true enables the public site', async () => {
  for (const env of [{}, { PUBLIC_SITE_ENABLED: 'false' }, { PUBLIC_SITE_ENABLED: 'yes' }]) {
    const root = await app.request('/', {}, env)
    assert.equal(root.status, 302)
    assert.equal(root.headers.get('location'), '/dashboard')
    for (const path of ['/docs', ...guides, '/docs/screenshots/first-page-view.png']) {
      assert.equal((await app.request(path, {}, env)).status, 404, path)
    }
  }
})

test('public pages and sign-in share one Hez Track social image', async () => {
  const image = 'https://hez-track.yehezgun.com/og.png'
  const response = await app.request('/og.png', {}, enabled)
  assert.equal(response.headers.get('content-type'), 'image/png')
  const png = new DataView(await response.arrayBuffer())
  assert.deepEqual([png.getUint32(16), png.getUint32(20)], [1200, 630])
  for (const path of ['/', '/docs', '/login']) {
    const response = await app.request(path, {}, enabled)
    const head = (await response.text()).split('</head>')[0]
    assert.ok(head.includes(`property="og:image" content="${image}"`), path)
    assert.ok(head.includes(`name="twitter:image" content="${image}"`), path)
    assert.match(head, /name="twitter:card" content="summary_large_image"/)
  }
})

test('landing page links to setup and shows the sample dashboard', async () => {
  const response = await app.request('/', {}, enabled)
  assert.equal(response.status, 200)
  const html = await response.text()
  assert.match(html, /href="\/docs\/deployment"/)
  assert.match(html, /href="\/docs\/docker"/)
  assert.match(html, /src="\/docs\/screenshots\/first-page-view.png"/)
  assert.match(html, /where visitors come from/)
})

test('the guide index leads to working pages and local PNG screenshots', async () => {
  const index = await app.request('/docs', {}, enabled)
  assert.equal(index.status, 200)
  const html = await index.text()
  for (const path of guides) {
    assert.ok(html.includes(`href="${path}"`), path)
    const page = await app.request(path, {}, enabled)
    assert.equal(page.status, 200, path)
    const body = await page.text()
    assert.match(body, /<h1/)
    if (path === '/docs/docker') {
      assert.match(body, /docker compose up -d --build/)
      assert.match(body, /PUBLIC_ORIGIN/)
      assert.match(body, /SQLite/)
    }
    if (path === '/docs/deployment') {
      assert.match(body, /Upgrade an existing instance/)
      assert.match(body, /pnpm exec cf d1 migrations apply/)
    }
    if (path === '/docs/troubleshooting') {
      assert.match(body, /href="\/docs\/traffic-sources"/)
    }
    if (path !== '/docs/quick-start') continue
    for (const guide of analyticsGuides) assert.ok(body.includes(`href="${guide}"`), guide)
    for (const name of ['register-site', 'install-tracker', 'first-page-view']) {
      const src = `/docs/screenshots/${name}.png`
      assert.ok(body.includes(`src="${src}"`), src)
      const image = await app.request(src, {}, enabled)
      assert.equal(image.headers.get('content-type'), 'image/png')
      assert.deepEqual([...new Uint8Array(await image.arrayBuffer()).slice(0, 4)], [137, 80, 78, 71])
    }
  }
  assert.equal((await app.request('/docs/unknown', {}, enabled)).status, 404)
})

test('dashboard still requires a login in both modes', async () => {
  for (const env of [{}, enabled]) {
    const dashboard = await app.request('/dashboard', {}, env)
    assert.equal(dashboard.status, 302)
    assert.equal(dashboard.headers.get('location'), '/login')
    assert.equal((await app.request('/login', {}, env)).status, 200)
  }
})

test('both dashboard states use local help only when enabled', async () => {
  const { dashboardPage } = await vite.ssrLoadModule('/src/views.tsx')
  const site = { id: 'sample', name: 'Shop', origin: 'https://shop.example' }
  for (const selected of [undefined, site]) {
    for (const publicSiteEnabled of [false, true]) {
      const html = dashboardPage({
        sites: selected ? [site] : [], selected, publicSiteEnabled,
        filter: resolveDashboardRange({}, Date.now()), trackerUrl: '/tracker.js',
      }).toString()
      const href = publicSiteEnabled ? '/docs/quick-start' : 'https://github.com/yehezkielgunawan/hez-track/blob/main/docs/quick-start.md'
      assert.ok(html.includes(`href="${href}"`), href)
    }
  }
})

test('dashboard presets preserve the site and show the active UTC window', async () => {
  const { dashboardPage } = await vite.ssrLoadModule('/src/views.tsx')
  const selected = { id: 'shop', name: 'Shop', origin: 'https://shop.example' }
  const render = (query) => dashboardPage({
    sites: [selected, { ...selected, id: 'other' }], selected,
    trackerUrl: '/tracker.js', filter: resolveDashboardRange(query, Date.UTC(2026, 11, 20, 15)),
  }).toString()

  const html = render({ range: '24h' })
  for (const range of ['24h', '3d', '7d', '14d', '30d', '90d']) {
    assert.ok(html.includes(`href="/dashboard?site=shop&amp;range=${range}"`), range)
  }
  assert.match(html, /aria-current="true"[^>]*>24 hours</)
  assert.match(html, /Dec 19, 2026, 15:00 – Dec 20, 2026, 15:00 UTC/)
  assert.match(html, /name="range" value="24h"/)
  const openCustom = /<details[^>]* open=""[^>]*><summary[^>]*>Custom/
  assert.doesNotMatch(html, openCustom)
  assert.match(render({}), /aria-current="true"[^>]*>7 days</)

  const custom = render({ from: '2026-12-01', to: '2026-12-09' })
  assert.match(custom, openCustom)
  assert.match(custom, /name="from" value="2026-12-01"/)
  assert.match(custom, /name="to" value="2026-12-09"/)
  assert.doesNotMatch(custom, /name="range"/)
})
