import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../src/tracker.js', import.meta.url), 'utf8')

function loadTracker() {
  const sent = []
  const location = new URL('https://example.com/home?private=1#top')
  const listeners = new Map()
  const window = { addEventListener: (type, callback) => listeners.set(type, callback) }
  function navigate(_state, _title, path) {
    location.href = new URL(path, location).href
  }
  const history = { pushState: navigate, replaceState: navigate }
  const context = {
    document: { currentScript: { src: 'https://track.example/tracker.js', dataset: { site: 'site-1' } } },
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
    payload: { siteId: 'site-1', type: 'pageview', path: '/home' },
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
})

test('a named event is sent separately from the page view', async () => {
  const { sent, window } = loadTracker()
  await window.hezTrack.track('signup')
  assert.deepEqual(sent.map(({ payload }) => payload), [
    { siteId: 'site-1', type: 'pageview', path: '/home' },
    { siteId: 'site-1', type: 'event', path: '/home', name: 'signup' },
  ])
})
