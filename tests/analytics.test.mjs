import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadAnalytics } from '../src/analytics.ts'
import { resolveDashboardRange } from '../src/date-range.ts'
import { trafficChannel } from '../src/traffic-channels.ts'
import { applyMigration, testDatabase } from './helpers/database.mjs'

test('channel classification prefers explicit campaign information and checks hostname boundaries', () => {
  for (const [medium, source, domain, tagged, channel] of [
    [' EMAIL ', 'launch', 'google.com', true, 'Email'],
    ['cpc', 'google', 'www.google.com', true, 'Paid'],
    [null, 'linkedin', null, true, 'Social'],
    [null, 'partner', 'google.com', true, 'Other'],
    [null, null, 'www.google.co.uk', false, 'Organic Search'],
    [null, null, 'google.com.example.org', false, 'Referral'],
    [null, null, 't.co', false, 'Social'],
    [null, null, null, true, 'Other'],
    [null, null, null, false, 'Direct / Unknown'],
  ]) {
    assert.equal(trafficChannel({ medium, source, domain, tagged }), channel)
  }
})

test('analytics compares adjacent UTC windows and groups only the selected site’s tracking data', async (context) => {
  const { database, DB } = testDatabase(context)
  applyMigration(database, '0002_traffic_attribution.sql')
  database.exec("INSERT INTO sites VALUES ('shop', 'Shop', 'https://shop.example'), ('other', 'Other', 'https://other.example')")
  const start = Date.UTC(2026, 11, 1)
  const hour = 3_600_000
  const insert = database.prepare(`INSERT INTO tracking_events
    (site_id, occurred_at, kind, path, name, is_entry, referrer_domain, utm_source, utm_medium, utm_campaign)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  for (const row of [
    ['shop', -24, 'pageview', '/old', null, 1, 'github.com'],
    ['shop', 0, 'pageview', '/pricing', null, 1, 'google.com', 'newsletter', 'email', 'launch'],
    ['shop', 0, 'pageview', '/pricing', null, 1, 'github.com', 'newsletter', 'email', 'launch'],
    ['shop', 1, 'pageview', '/legacy', null, null],
    ['shop', 3, 'pageview', '/pricing', null, 0],
    ['shop', 4, 'pageview', '/', null, 1],
    ['shop', 23, 'event', '/', 'signup', null],
    ['shop', 24, 'pageview', '/after', null, 1],
    ['other', 0, 'pageview', '/other', null, 1, 'other.com'],
  ]) {
    const [site, offset, kind, path, name, entry, domain = null, source = null, medium = null, campaign = null] = row
    insert.run(site, start + offset * hour, kind, path, name, entry, domain, source, medium, campaign)
  }

  const result = await loadAnalytics(DB, 'shop', resolveDashboardRange({ range: '24h' }, start + 24 * hour).bounds)
  assert.deepEqual(result.totals, {
    pageViews: { count: 5, previous: 1, change: 400 },
    events: { count: 1, previous: 0, change: null },
    referrals: { count: 2, previous: 1, change: null },
  })
  assert.equal(result.unavailable, 1)
  assert.equal(result.arrivals, 3)
  assert.deepEqual(result.sources, [{ label: 'newsletter', count: 2 }, { label: 'Direct / Unknown', count: 1 }])
  assert.deepEqual(result.channels, [{ label: 'Email', count: 2 }, { label: 'Direct / Unknown', count: 1 }])
  assert.deepEqual(result.campaigns, [{ name: 'launch', source: 'newsletter', medium: 'email', count: 2 }])
  assert.deepEqual(result.pages[0], { label: '/pricing', count: 3 })
  assert.deepEqual(result.events, [{ label: 'signup', count: 1 }])
  assert.equal(result.trend.points.length, 24)
  assert.deepEqual(result.trend.points[2], { start: start + 2 * hour, end: start + 3 * hour, pageViews: 0, events: 0 })
  assert.equal(result.trend.points.at(-1).events, 1)
})

test('long custom ranges use bounded UTC month groups and handle empty data', async (context) => {
  const { database, DB } = testDatabase(context)
  applyMigration(database, '0002_traffic_attribution.sql')
  const range = resolveDashboardRange({ from: '0000-01-01', to: '9999-12-31' }, 0).bounds
  const { trend } = await loadAnalytics(DB, 'missing', range)
  assert.equal(trend.unit, 'month')
  assert.ok(trend.points.length <= 120)
  assert.equal(trend.points[0].start, range.start)
  assert.equal(trend.points.at(-1).end, range.endExclusive)
  assert.ok(trend.points.every((point) => point.pageViews === 0 && point.events === 0))
})
