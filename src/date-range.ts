export const day = 86_400_000

export const presets = [
  { value: '24h', label: '24 hours', days: 1 },
  { value: '3d', label: '3 days', days: 3 },
  { value: '7d', label: '7 days', days: 7 },
  { value: '14d', label: '14 days', days: 14 },
  { value: '30d', label: '30 days', days: 30 },
  { value: '90d', label: '90 days', days: 90 },
] as const

function utcDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN
  const time = Date.parse(value)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : NaN
}

export function parseUtcDateRange(from: string, to: string) {
  const start = utcDate(from)
  const end = utcDate(to)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return null
  return { start, endExclusive: end + day }
}

type RangeQuery = { range?: string; from?: string; to?: string }

export function resolveDashboardRange(query: RangeQuery, now: number) {
  const from = query.from ?? new Date(now - 6 * day).toISOString().slice(0, 10)
  const to = query.to ?? new Date(now).toISOString().slice(0, 10)
  if (query.from !== undefined || query.to !== undefined) {
    const bounds = query.range === undefined ? parseUtcDateRange(from, to) : null
    return { preset: null, from, to, bounds }
  }

  const preset = presets.find(({ value }) => value === (query.range ?? '7d'))
  if (!preset) return { preset: null, from, to, bounds: null }
  const bounds = { start: now - preset.days * day, endExclusive: now }
  return { preset: preset.value, from, to, bounds }
}
