import { Hono } from 'hono'
import firstView from '../../docs/images/first-page-view.png?inline'
import install from '../../docs/images/install-tracker.png?inline'
import register from '../../docs/images/register-site.png?inline'
import { docsPage, guides } from './docs'
import { landingPage } from './landing'

const publicSite = new Hono<{ Bindings: Env }>()

publicSite.get('/', (c) => c.env.PUBLIC_SITE_ENABLED === 'true'
  ? c.html(landingPage())
  : c.redirect('/dashboard', 302))

publicSite.use('/docs/*', async (c, next) => {
  if (c.env.PUBLIC_SITE_ENABLED !== 'true') return c.notFound()
  await next()
})
publicSite.get('/docs', (c) => c.html(docsPage()))
for (const guide of guides) {
  publicSite.get(guide.path, (c) => c.html(docsPage(guide)))
}

// Serve the bundled PNGs under the same origin to keep the existing image policy.
const screenshots = { 'first-page-view': firstView, 'install-tracker': install, 'register-site': register }
for (const [name, dataUrl] of Object.entries(screenshots)) {
  publicSite.get(`/docs/screenshots/${name}.png`, (c) => {
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (byte) => byte.charCodeAt(0))
    return c.body(bytes, 200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300' })
  })
}

export default publicSite
