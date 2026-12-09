(() => {
  const script = document.currentScript
  const siteId = script?.dataset.site
  if (!siteId || window.hezTrack) return

  const endpoint = new URL('/api/collect', script.src)

  function send(type, name) {
    return fetch(endpoint, {
      method: 'POST',
      credentials: 'omit',
      keepalive: true,
      referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ siteId, type, path: location.pathname, name }),
    }).then(() => undefined, () => undefined)
  }

  let lastPath = location.pathname

  function trackNavigation() {
    if (location.pathname === lastPath) return
    lastPath = location.pathname
    void send('pageview')
  }

  for (const method of ['pushState', 'replaceState']) {
    const original = history[method]
    history[method] = function (...args) {
      const result = original.apply(this, args)
      trackNavigation()
      return result
    }
  }

  window.addEventListener('popstate', trackNavigation)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      lastPath = location.pathname
      void send('pageview')
    }
  })
  window.hezTrack = {
    track(name) {
      if (typeof name === 'string' && name.trim() && name.trim().length <= 80) {
        return send('event', name)
      }
      return Promise.resolve()
    },
  }
  void send('pageview')
})()
