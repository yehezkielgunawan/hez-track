import { Hono } from 'hono'
import { loadAnalytics } from './analytics'
import { requireOwner } from './auth'
import { resolveDashboardRange } from './date-range'
import type { Site } from './sites'
import { dashboardPage } from './views'

import type { AppEnv } from './environment'

const dashboard = new Hono<AppEnv>()

dashboard.get('/dashboard', requireOwner, async (c) => {
  const db = c.env.DB
  const { results: sites } = await db.prepare('SELECT id, name, origin FROM sites ORDER BY name, id').all<Site>()
  const selectedId = c.req.query('site')
  const selected = selectedId === undefined ? sites[0] : sites.find((site) => site.id === selectedId)
  if (selectedId !== undefined && !selected) return c.text('Site not found.', 404)

  const filter = resolveDashboardRange(c.req.query(), Date.now())
  const range = filter.bounds
  let error: string | undefined
  if (!range) error = 'Enter a valid date range.'
  else if (c.req.query('error') === 'duplicate-site') error = 'That origin is already registered.'
  else if (c.req.query('error') === 'invalid-site') error = 'Enter a name and an origin such as https://example.com.'

  const analytics = selected && range ? await loadAnalytics(db, selected.id, range) : undefined
  const metric = c.req.query('metric') === 'events' ? 'events' : 'pageViews'

  return c.html(dashboardPage({
    sites, selected, filter, analytics, metric, error,
    publicSiteEnabled: c.env.PUBLIC_SITE_ENABLED === 'true',
    trackerUrl: new URL('/tracker.js', c.env.publicOrigin ?? c.req.url).href,
  }), range ? 200 : 400)
})

export default dashboard
