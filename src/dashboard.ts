import { Hono } from 'hono'
import { requireOwner } from './auth'
import { day, parseUtcDateRange } from './date-range'
import type { Site } from './sites'
import { dashboardPage } from './views'

export type Count = { label: string; count: number }

const dashboard = new Hono<{ Bindings: Env }>()

dashboard.get('/dashboard', requireOwner, async (c) => {
  const db = c.env.DB
  const { results: sites } = await db.prepare('SELECT id, name, origin FROM sites ORDER BY name, id').all<Site>()
  const selectedId = c.req.query('site')
  const selected = selectedId === undefined ? sites[0] : sites.find((site) => site.id === selectedId)
  if (selectedId !== undefined && !selected) return c.text('Site not found.', 404)

  const now = Date.now()
  const from = c.req.query('from') ?? new Date(now - 6 * day).toISOString().slice(0, 10)
  const to = c.req.query('to') ?? new Date(now).toISOString().slice(0, 10)
  const range = parseUtcDateRange(from, to)
  let error: string | undefined
  if (!range) error = 'Enter a valid date range.'
  else if (c.req.query('error') === 'duplicate-site') error = 'That origin is already registered.'
  else if (c.req.query('error') === 'invalid-site') error = 'Enter a name and an origin such as https://example.com.'

  let pageViews: Count[] = []
  let events: Count[] = []
  if (selected && range) {
    const [pagesResult, eventsResult] = await db.batch<Count>([
      db.prepare(`SELECT path AS label, COUNT(*) AS count FROM tracking_events
        WHERE site_id = ? AND occurred_at >= ? AND occurred_at < ? AND kind = 'pageview'
        GROUP BY path ORDER BY count DESC, label ASC`).bind(selected.id, range.start, range.endExclusive),
      db.prepare(`SELECT name AS label, COUNT(*) AS count FROM tracking_events
        WHERE site_id = ? AND occurred_at >= ? AND occurred_at < ? AND kind = 'event'
        GROUP BY name ORDER BY count DESC, label ASC`).bind(selected.id, range.start, range.endExclusive),
    ])
    pageViews = pagesResult.results
    events = eventsResult.results
  }

  return c.html(dashboardPage({
    sites, selected, from, to, pageViews, events, error,
    publicSiteEnabled: c.env.PUBLIC_SITE_ENABLED === 'true',
    trackerUrl: new URL('/tracker.js', c.req.url).href,
  }), range ? 200 : 400)
})

export default dashboard
