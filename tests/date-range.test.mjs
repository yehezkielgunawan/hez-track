import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseUtcDateRange, resolveDashboardRange } from '../src/date-range.ts'

const now = Date.parse('2026-01-02T15:30:42.123Z')

test('presets roll back from the request time, defaulting to seven days', () => {
  for (const [range, days] of [['24h', 1], ['3d', 3], ['7d', 7], ['14d', 14], ['30d', 30], ['90d', 90]]) {
    const filter = resolveDashboardRange({ range }, now)
    assert.equal(filter.preset, range)
    assert.deepEqual(filter.bounds, { start: now - days * 86_400_000, endExclusive: now })
  }
  assert.deepEqual(resolveDashboardRange({}, now), resolveDashboardRange({ range: '7d' }, now))
})

test('custom URLs retain inclusive UTC dates and missing endpoint defaults', () => {
  const dates = { from: '2025-12-30', to: '2026-01-01' }
  assert.deepEqual(resolveDashboardRange(dates, now), {
    ...dates, preset: null, bounds: parseUtcDateRange(dates.from, dates.to),
  })
  assert.equal(resolveDashboardRange({ from: dates.from }, now).to, '2026-01-02')
  assert.equal(resolveDashboardRange({ to: dates.to }, now).from, '2025-12-27')
  assert.equal(resolveDashboardRange({ from: dates.to, to: dates.from }, now).bounds, null)
})

test('rejects unknown presets and ambiguous filters', () => {
  for (const query of [{ range: '' }, { range: '1d' }, { range: '7d', from: '2026-01-01' }]) {
    assert.equal(resolveDashboardRange(query, now).bounds, null)
  }
})

test('includes the full final day using the next UTC midnight as an exclusive boundary', () => {
  assert.deepEqual(parseUtcDateRange('2024-02-29', '2024-03-01'), {
    start: Date.UTC(2024, 1, 29),
    endExclusive: Date.UTC(2024, 2, 2),
  })
})

test('rejects impossible, malformed, and reversed date ranges', () => {
  assert.equal(parseUtcDateRange('2026-02-30', '2026-03-01'), null)
  assert.equal(parseUtcDateRange('2026-02-01', '2026-2-28'), null)
  assert.equal(parseUtcDateRange('2026-03-02', '2026-03-01'), null)
})
