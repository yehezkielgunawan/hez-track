import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseUtcDateRange } from '../src/date-range.ts'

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
