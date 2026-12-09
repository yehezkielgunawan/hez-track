export const day = 86_400_000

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
