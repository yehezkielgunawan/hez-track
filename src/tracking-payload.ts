import { parseAttribution, type Attribution } from './attribution.ts'

type TrackingPayload = {
  siteId: string
  type: 'pageview' | 'event'
  path: string
  name: string | null
  attribution?: Attribution
}

export function parseTrackingPayload(payload: unknown): TrackingPayload | { error: string } {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Invalid tracking payload.' }
  }

  const { siteId, type, path, name } = payload as Record<string, unknown>
  if (typeof siteId !== 'string' || !/^[0-9a-f-]{36}$/.test(siteId)
    || (type !== 'pageview' && type !== 'event')
    || typeof path !== 'string' || !path.startsWith('/') || path.length > 4096) {
    return { error: 'Invalid tracking payload.' }
  }

  const pathname = path.split(/[?#]/, 1)[0]
  const eventName = typeof name === 'string' ? name.trim() : ''
  if (pathname.length > 2048 || /[\x00-\x1f\x7f]/.test(pathname)
    || (type === 'event' && (!eventName || eventName.length > 80 || /[\x00-\x1f\x7f]/.test(eventName)))) {
    return { error: 'Invalid path or event name.' }
  }

  const attribution = type === 'pageview' ? parseAttribution(payload as Record<string, unknown>) : undefined
  return { siteId, type, path: pathname, name: type === 'event' ? eventName : null, ...(attribution && { attribution }) }
}
