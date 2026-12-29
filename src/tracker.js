(() => {
  const script = document.currentScript
  const siteId = script?.dataset.site
  if (!siteId || window.hezTrack) return

  const endpoint = new URL('/api/collect', script.src)

  function send(type, name, attribution) {
    return fetch(endpoint, {
      method: 'POST',
      credentials: 'omit',
      keepalive: true,
      referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ siteId, type, path: location.pathname, name, ...attribution }),
    }).then(() => undefined, () => undefined)
  }

  function arrival() {
    const navigation = globalThis.performance?.getEntriesByType?.('navigation')[0]?.type
    if (navigation === 'reload' || navigation === 'back_forward') return { entry: false }

    let referrer
    if (document.referrer) {
      try {
        referrer = new URL(document.referrer)
      } catch {
        // Treat an unparseable referrer as unavailable.
      }
    }

    const host = referrer?.hostname.replace(/\.$/, '')
    if (host && host === location.hostname.replace(/\.$/, '')) return { entry: false }

    const attribution = { entry: true }
    if (host && host.includes('.') && !/^[\d.]+$/.test(host)
      && (referrer.protocol === 'https:' || referrer.protocol === 'http:')) {
      attribution.referrerDomain = host
    }
    const params = new URL(location.href).searchParams
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
      const raw = params.get(key)
      const value = raw?.trim()
      if (value && value.length <= 200 && !/[\x00-\x1f\x7f]/.test(raw)) attribution[key] = value
    }
    return attribution
  }

  let lastPath = location.pathname

  function trackNavigation() {
    if (location.pathname === lastPath) return
    lastPath = location.pathname
    void send('pageview', undefined, { entry: false })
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
      void send('pageview', undefined, { entry: false })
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
  void send('pageview', undefined, arrival())
})()
