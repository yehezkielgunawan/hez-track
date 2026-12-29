import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../src/tracker.js', import.meta.url), 'utf8')

function loadTracker({ href = 'https://example.com/home?private=1#top', referrer = '', navigation = 'navigate' } = {}) {
  const sent = []
  const location = new URL(href)
  const listeners = new Map()
  const window = { addEventListener: (type, callback) => listeners.set(type, callback) }
  function navigate(_state, _title, path) {
    location.href = new URL(path, location).href
  }
  const history = { pushState: navigate, replaceState: navigate }
  const context = {
    document: { referrer, currentScript: { src: 'https://track.example/tracker.js', dataset: { site: 'site-1' } } },
    performance: { getEntriesByType: () => [{ type: navigation }] },
    fetch(url, options) {
      sent.push({ url: url.href, credentials: options.credentials, payload: JSON.parse(options.body) })
      return Promise.resolve()
    },
    history, location, URL, window,
  }
  runInNewContext(source, context)
  return { context, history, listeners, location, sent, window }
}

test('initial page view omits credentials, query, and fragment even if loaded twice', () => {
  const { context, sent } = loadTracker()
  runInNewContext(source, context)
  assert.deepEqual(sent, [{
    url: 'https://track.example/api/collect',
    credentials: 'omit',
    payload: { siteId: 'site-1', type: 'pageview', path: '/home', entry: true },
  }])
})

test('only pathname changes produce additional page views during navigation', () => {
  const { history, listeners, location, sent } = loadTracker()
  history.pushState(null, '', '?view=list#results')
  history.pushState(null, '', '/pricing')
  history.replaceState(null, '', '/checkout')
  location.pathname = '/pricing'
  listeners.get('popstate')()
  assert.deepEqual(sent.map(({ payload }) => payload.path), ['/home', '/pricing', '/checkout', '/pricing'])
  assert.deepEqual(sent.map(({ payload }) => payload.entry), [true, false, false, false])
})

test('a named event is sent separately from the page view', async () => {
  const { sent, window } = loadTracker()
  await window.hezTrack.track('signup')
  assert.deepEqual(sent.map(({ payload }) => payload), [
    { siteId: 'site-1', type: 'pageview', path: '/home', entry: true },
    { siteId: 'site-1', type: 'event', path: '/home', name: 'signup' },
  ])
})

test('an arrival sends only the referrer hostname and supported bounded campaign values', () => {
  const { sent } = loadTracker({
    href: `https://example.com/offer?utm_source=newsletter&utm_medium=email&utm_campaign=spring&utm_term=topic&utm_content=hero&utm_id=secret&private=1`,
    referrer: 'https://news.example.com:8443/path?secret=yes#private',
  })
  assert.deepEqual(sent[0].payload, {
    siteId: 'site-1', type: 'pageview', path: '/offer', entry: true, referrerDomain: 'news.example.com',
    utm_source: 'newsletter', utm_medium: 'email', utm_campaign: 'spring', utm_term: 'topic', utm_content: 'hero',
  })
  const oversized = loadTracker({ href: `https://example.com/?utm_term=${'x'.repeat(201)}&utm_source=bad%0Asource` })
  assert.deepEqual(oversized.sent[0].payload, { siteId: 'site-1', type: 'pageview', path: '/', entry: true })
})

test('internal navigation, reloads and history restores do not create arrivals', () => {
  const internal = loadTracker({ href: 'https://example.com/?utm_source=internal', referrer: 'https://example.com/other' })
  assert.deepEqual(internal.sent[0].payload, { siteId: 'site-1', type: 'pageview', path: '/', entry: false })
  for (const navigation of ['reload', 'back_forward']) {
    const { listeners, sent } = loadTracker({ referrer: 'https://github.com/', navigation })
    listeners.get('pageshow')({ persisted: true })
    assert.deepEqual(sent.map(({ payload }) => payload.entry), [false, false])
    assert.ok(sent.every(({ payload }) => !('referrerDomain' in payload)))
  }
})
