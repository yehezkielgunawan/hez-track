import { Hono } from 'hono'
import socialCard from '../og.png?inline'
import firstView from '../../docs/images/first-page-view.png?inline'
import install from '../../docs/images/install-tracker.png?inline'
import register from '../../docs/images/register-site.png?inline'
import { docsPage, guides } from './docs'
import { landingPage } from './landing'

import type { AppEnv } from '../environment'

const publicSite = new Hono<AppEnv>()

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
const images = {
  '/og.png': socialCard,
  '/docs/screenshots/first-page-view.png': firstView,
  '/docs/screenshots/install-tracker.png': install,
  '/docs/screenshots/register-site.png': register,
}
for (const [path, dataUrl] of Object.entries(images)) {
  publicSite.get(path, (c) => {
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (byte) => byte.charCodeAt(0))
    return c.body(bytes, 200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300' })
  })
}

export default publicSite
