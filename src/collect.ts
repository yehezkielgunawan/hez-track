import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { parseTrackingPayload } from './tracking-payload'

import type { AppEnv } from './environment'

const collect = new Hono<AppEnv>()

collect.post('/api/collect', bodyLimit({ maxSize: 8192 }), async (c) => {
  const contentType = c.req.header('Content-Type')?.split(';')[0]
  if (contentType !== 'text/plain' && contentType !== 'application/json') {
    return c.json({ error: 'Expected a tracking payload.' }, 400)
  }

  const payload = parseTrackingPayload(await c.req.json().catch(() => null))
  if ('error' in payload) return c.json(payload, 400)
  const { siteId, type, path, name, attribution } = payload

  const origin = c.req.header('Origin')
  if (!origin || origin === 'null') return c.json({ error: 'Invalid site origin.' }, 403)
  const site = await c.env.DB.prepare('SELECT origin FROM sites WHERE id = ?')
    .bind(siteId).first<{ origin: string }>()
  if (!site) return c.json({ error: 'Unknown site.' }, 404)
  if (site.origin !== origin) return c.json({ error: 'Invalid site origin.' }, 403)

  const arrival = attribution?.entry && attribution.referrerDomain !== new URL(site.origin).hostname.replace(/\.$/, '')
    ? attribution : null
  await c.env.DB.prepare(`INSERT INTO tracking_events (
    site_id, kind, path, name, occurred_at, is_entry, referrer_domain,
    utm_source, utm_medium, utm_campaign, utm_term, utm_content
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    siteId, type, path, name, Date.now(), attribution ? Number(Boolean(arrival)) : null,
    arrival?.referrerDomain ?? null, arrival?.utm_source ?? null, arrival?.utm_medium ?? null,
    arrival?.utm_campaign ?? null, arrival?.utm_term ?? null, arrival?.utm_content ?? null,
  ).run()

  c.header('Access-Control-Allow-Origin', origin)
  c.header('Vary', 'Origin')
  return c.body(null, 204)
})

export default collect
