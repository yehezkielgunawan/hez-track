import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseTrackingPayload } from '../src/tracking-payload.ts'

const siteId = '6e36e116-3cf1-4b95-9856-5d42a2ed3760'

test('page views keep the pathname only and cannot carry an event name', () => {
  const result = parseTrackingPayload({ siteId, type: 'pageview', path: '/pricing?secret=x#section', name: 'signup' })
  assert.deepEqual(result, { siteId, type: 'pageview', path: '/pricing', name: null })
})

test('custom events trim their names', () => {
  const result = parseTrackingPayload({ siteId, type: 'event', path: '/', name: ' signup ' })
  assert.deepEqual(result, { siteId, type: 'event', path: '/', name: 'signup' })
})

test('custom events require a nonblank name', () => {
  for (const name of [undefined, ' ', 21]) {
    assert.deepEqual(parseTrackingPayload({ siteId, type: 'event', path: '/', name }), {
      error: 'Invalid path or event name.',
    })
  }
})

test('malformed and oversized tracking data are rejected', () => {
  for (const payload of [null, [], { siteId: 'bad-id', type: 'pageview', path: '/' }]) {
    assert.deepEqual(parseTrackingPayload(payload), { error: 'Invalid tracking payload.' })
  }
  assert.deepEqual(parseTrackingPayload({ siteId, type: 'pageview', path: '/' + 'a'.repeat(2048) }), {
    error: 'Invalid path or event name.',
  })
})

test('arrival data is normalized and invalid optional fields are discarded', () => {
  const result = parseTrackingPayload({
    siteId, type: 'pageview', path: '/', entry: true, referrerDomain: 'WWW.Google.COM.',
    utm_source: ' newsletter ', utm_medium: ' email ', utm_campaign: 'bad\nvalue',
    utm_term: 'x'.repeat(201), utm_content: 'hero', private: 'ignored',
  })
  assert.deepEqual(result.attribution, {
    entry: true, referrerDomain: 'www.google.com',
    utm_source: 'newsletter', utm_medium: 'email', utm_campaign: null, utm_term: null, utm_content: 'hero',
  })
  for (const referrerDomain of ['https://google.com/a', 'google.com:80', 'user@google.com', '192.0.2.1', '[::1]']) {
    assert.equal(parseTrackingPayload({ siteId, type: 'pageview', path: '/', entry: true, referrerDomain })
      .attribution.referrerDomain, null)
  }
})

test('old clients, internal page views and custom events cannot attach arrival metadata', () => {
  const payload = { siteId, type: 'pageview', path: '/', utm_source: 'newsletter' }
  assert.equal(parseTrackingPayload(payload).attribution, undefined)
  assert.deepEqual(parseTrackingPayload({ ...payload, entry: false }).attribution, { entry: false })
  assert.equal(parseTrackingPayload({ ...payload, type: 'event', name: 'signup', entry: true }).attribution, undefined)
})
