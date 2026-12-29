import { day } from './date-range.ts'
import type { Database } from './database/types'
import { trafficChannel, type TrafficChannel } from './traffic-channels.ts'

const hour = day / 24
type Bounds = { start: number; endExclusive: number }
export type Count = { label: string; count: number }
export type Comparison = { count: number; previous: number; change: number | null }
export type Campaign = { name: string; source: string | null; medium: string | null; count: number }
export type TrendPoint = { start: number; end: number; pageViews: number; events: number }
export type Trend = { unit: 'hour' | 'day' | 'week' | 'month'; points: TrendPoint[] }
type ChannelCount = { label: TrafficChannel; count: number }
type Totals = { pageViews: number; events: number; referrals: number; unavailable: number }
type TotalRow = Totals & { currentPeriod: number }
type TrendRow = Pick<Totals, 'pageViews' | 'events'> & { bucket: number }
type ArrivalRow = { source: string | null; medium: string | null; campaign: string | null; domain: string | null; tagged: number; count: number }

export type Analytics = {
  totals: { pageViews: Comparison; events: Comparison; referrals: Comparison }
  trend: Trend
  pages: Count[]
  events: Count[]
  sources: Count[]
  channels: ChannelCount[]
  campaigns: Campaign[]
  arrivals: number
  unavailable: number
}

const emptyTotals: Totals = { pageViews: 0, events: 0, referrals: 0, unavailable: 0 }
const byCount = (a: Count, b: Count) => b.count - a.count || a.label.localeCompare(b.label)
const compare = (count: number, previous: number, comparable = true): Comparison => ({
  count, previous, change: comparable && previous > 0 ? 100 * (count - previous) / previous : null,
})

function trendBuckets({ start, endExclusive }: Bounds): {
  unit: Trend['unit']
  expression: string
  parameters: number[]
  count: number
  boundary: (index: number) => number
} {
  const duration = endExclusive - start
  const unit = duration <= 2 * day ? 'hour' : duration <= 120 * day ? 'day' : duration <= 730 * day ? 'week' : 'month'
  if (unit !== 'month') {
    const interval = { hour, day, week: 7 * day }[unit]
    return {
      unit,
      expression: 'CAST((occurred_at - ?) / ? AS INTEGER)',
      parameters: [start, interval],
      count: Math.ceil(duration / interval),
      boundary: (index: number) => start + index * interval,
    }
  }

  const monthNumber = (timestamp: number) => {
    const date = new Date(timestamp)
    return date.getUTCFullYear() * 12 + date.getUTCMonth()
  }
  const first = monthNumber(start)
  const months = monthNumber(endExclusive - 1) - first + 1
  const interval = Math.ceil(months / 120)
  return {
    unit,
    expression: `CAST(((CAST(strftime('%Y', occurred_at / 1000.0, 'unixepoch') AS INTEGER) * 12
      + CAST(strftime('%m', occurred_at / 1000.0, 'unixepoch') AS INTEGER) - 1) - ?) / ? AS INTEGER)`,
    parameters: [first, interval],
    count: Math.ceil(months / interval),
    boundary: (index: number) => {
      const date = new Date(0)
      date.setUTCFullYear(0, first + index * interval, 1)
      return date.getTime()
    },
  }
}

function summarizeArrivals(rows: ArrivalRow[]) {
  const channels = new Map<TrafficChannel, number>()
  const sources = new Map<string | null, number>()
  const campaigns = new Map<string, Campaign>()
  let arrivals = 0
  let unspecified = 0
  for (const { source, medium, campaign, domain, tagged, count } of rows) {
    arrivals += count
    const channel = trafficChannel({ source, medium, domain, tagged: Boolean(tagged) })
    channels.set(channel, (channels.get(channel) ?? 0) + count)
    const label = source ?? domain
    if (label === null && tagged) unspecified += count
    else sources.set(label, (sources.get(label) ?? 0) + count)

    if (campaign) {
      const key = JSON.stringify([campaign, source, medium])
      const row = campaigns.get(key) ?? { name: campaign, source, medium, count: 0 }
      row.count += count
      campaigns.set(key, row)
    }
  }
  const sourceRows = Array.from(sources, ([label, count]) => ({ label: label ?? 'Direct / Unknown', count }))
  if (unspecified) sourceRows.push({ label: 'Unspecified campaign source', count: unspecified })
  return {
    arrivals,
    sources: sourceRows.sort(byCount),
    channels: Array.from(channels, ([label, count]) => ({ label, count })).sort(byCount),
    campaigns: Array.from(campaigns.values()).sort((a, b) =>
      b.count - a.count || a.name.localeCompare(b.name)
      || (a.source ?? '').localeCompare(b.source ?? '') || (a.medium ?? '').localeCompare(b.medium ?? '')),
  }
}

export async function loadAnalytics(db: Database, siteId: string, bounds: Bounds): Promise<Analytics> {
  const { start, endExclusive } = bounds
  const previousStart = start - (endExclusive - start)
  const buckets = trendBuckets(bounds)
  const window = 'site_id = ? AND occurred_at >= ? AND occurred_at < ?'
  const countKinds = "COUNT(CASE WHEN kind = 'pageview' THEN 1 END) AS pageViews, COUNT(CASE WHEN kind = 'event' THEN 1 END) AS events"
  const totalStatement = db.prepare(`SELECT occurred_at >= ? AS currentPeriod, ${countKinds},
      COUNT(CASE WHEN is_entry = 1 AND referrer_domain IS NOT NULL THEN 1 END) AS referrals,
      COUNT(CASE WHEN kind = 'pageview' AND is_entry IS NULL THEN 1 END) AS unavailable
    FROM tracking_events WHERE ${window} GROUP BY currentPeriod`).bind(start, siteId, previousStart, endExclusive)
  const trendStatement = db.prepare(`SELECT ${buckets.expression} AS bucket, ${countKinds}
    FROM tracking_events WHERE ${window} GROUP BY bucket`).bind(...buckets.parameters, siteId, start, endExclusive)
  const arrivalsStatement = db.prepare(`SELECT utm_source AS source, utm_medium AS medium, utm_campaign AS campaign,
      referrer_domain AS domain, COALESCE(utm_source, utm_medium, utm_campaign, utm_term, utm_content) IS NOT NULL AS tagged,
      COUNT(*) AS count
    FROM tracking_events WHERE ${window} AND kind = 'pageview' AND is_entry = 1
    GROUP BY source, medium, campaign, domain, tagged`).bind(siteId, start, endExclusive)
  const ranking = (kind: 'pageview' | 'event', column: 'path' | 'name') =>
    db.prepare(`SELECT ${column} AS label, COUNT(*) AS count FROM tracking_events
      WHERE ${window} AND kind = ? GROUP BY ${column} ORDER BY count DESC, label ASC`).bind(siteId, start, endExclusive, kind)

  const [totalsResult, trendResult, arrivalsResult, pages, events] = await db.batch([
    totalStatement, trendStatement, arrivalsStatement, ranking('pageview', 'path'), ranking('event', 'name'),
  ])
  const periods = totalsResult.results as TotalRow[]
  const current = periods.find((row) => row.currentPeriod === 1) ?? emptyTotals
  const previous = periods.find((row) => row.currentPeriod === 0) ?? emptyTotals
  const activity = new Map((trendResult.results as TrendRow[]).map((row) => [row.bucket, row]))
  const points = Array.from({ length: buckets.count }, (_, i) => ({
    start: Math.max(start, buckets.boundary(i)),
    end: Math.min(endExclusive, buckets.boundary(i + 1)),
    pageViews: activity.get(i)?.pageViews ?? 0,
    events: activity.get(i)?.events ?? 0,
  }))

  return {
    totals: {
      pageViews: compare(current.pageViews, previous.pageViews),
      events: compare(current.events, previous.events),
      referrals: compare(current.referrals, previous.referrals, current.unavailable === 0 && previous.unavailable === 0),
    },
    trend: { unit: buckets.unit, points },
    pages: pages.results as Count[],
    events: events.results as Count[],
    unavailable: current.unavailable,
    ...summarizeArrivals(arrivalsResult.results as ArrivalRow[]),
  }
}
