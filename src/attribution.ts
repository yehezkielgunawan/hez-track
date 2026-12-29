export type Attribution = { entry: false } | {
  entry: true
  referrerDomain: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  utm_term: string | null
  utm_content: string | null
}

function referrerHostname(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 254) return null
  const host = value.toLowerCase().replace(/\.$/, '')
  const labels = host.split('.')
  if (labels.length < 2 || /^[\d.]+$/.test(host)
    || labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return null
  return host
}

function campaignValue(value: unknown): string | null {
  if (typeof value !== 'string' || /[\x00-\x1f\x7f]/.test(value)) return null
  const trimmed = value.trim()
  return trimmed && trimmed.length <= 200 ? trimmed : null
}

export function parseAttribution(input: Record<string, unknown>): Attribution | undefined {
  if (input.entry === false) return { entry: false }
  if (input.entry !== true) return
  return {
    entry: true,
    referrerDomain: referrerHostname(input.referrerDomain),
    utm_source: campaignValue(input.utm_source),
    utm_medium: campaignValue(input.utm_medium),
    utm_campaign: campaignValue(input.utm_campaign),
    utm_term: campaignValue(input.utm_term),
    utm_content: campaignValue(input.utm_content),
  }
}
