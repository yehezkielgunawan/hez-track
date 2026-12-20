import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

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
const guides = ['/docs/deployment', '/docs/quick-start', '/docs/events', '/docs/troubleshooting']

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
  const image = 'https://og-image-rev.yehezgun.com/og?title=Hez+Track&amp;description=Self-hostable+website+analytics+powered+by+Cloudflare+Workers.&amp;siteName=Hez+Track'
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
  assert.match(html, /src="\/docs\/screenshots\/first-page-view.png"/)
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
    if (path !== '/docs/quick-start') continue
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
        pageViews: [], events: [], from: '2026-01-01', to: '2026-01-01', trackerUrl: '/tracker.js',
      }).toString()
      const href = publicSiteEnabled ? '/docs/quick-start' : 'https://github.com/yehezkielgunawan/hez-track/blob/main/docs/quick-start.md'
      assert.ok(html.includes(`href="${href}"`), href)
    }
  }
})
