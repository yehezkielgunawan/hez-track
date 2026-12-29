import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { requireOwner, sameOriginForm } from './auth'

import type { AppEnv } from './environment'

export type Site = { id: string; name: string; origin: string }

const sites = new Hono<AppEnv>()

sites.post('/sites', sameOriginForm, requireOwner, bodyLimit({ maxSize: 4096 }), async (c) => {
  const form = new URLSearchParams(await c.req.text())
  const name = form.get('name')?.trim()
  const url = URL.parse(form.get('origin')?.trim() ?? '')
  if (!name || name.length > 80 || !url || !['http:', 'https:'].includes(url.protocol)
    || url.username || url.password || url.pathname !== '/' || url.search || url.hash
    || url.origin.length > 253) {
    return c.redirect('/dashboard?error=invalid-site', 303)
  }

  const id = crypto.randomUUID()
  const result = await c.env.DB.prepare(
    'INSERT INTO sites (id, name, origin) VALUES (?, ?, ?) ON CONFLICT(origin) DO NOTHING',
  ).bind(id, name, url.origin).run()
  if (result.meta.changes === 0) return c.redirect('/dashboard?error=duplicate-site', 303)
  return c.redirect(`/dashboard?site=${id}`, 303)
})

export default sites
