const searchDomains = ['bing.com', 'duckduckgo.com', 'search.yahoo.com', 'baidu.com', 'yandex.com', 'yandex.ru', 'ecosia.org']
const socialDomains = ['facebook.com', 'instagram.com', 'linkedin.com', 'lnkd.in', 'reddit.com', 't.co', 'twitter.com', 'x.com', 'youtube.com', 'tiktok.com', 'bsky.app', 'threads.net']

export type TrafficChannel = 'Organic Search' | 'Social' | 'Email' | 'Paid' | 'Referral' | 'Direct / Unknown' | 'Other'

export function trafficChannel({ medium, source, domain, tagged }: {
  medium: string | null
  source: string | null
  domain: string | null
  tagged: boolean
}): TrafficChannel {
  const tag = medium?.trim().toLowerCase()
  if (tag === 'email' || tag === 'newsletter') return 'Email'
  if (tag && /^(?:cpc|ppc|cpm|paid(?:[-_ ].*)?)$/.test(tag)) return 'Paid'
  if (tag === 'organic' || tag === 'organic-search') return 'Organic Search'
  if (tag === 'social' || tag === 'social-media') return 'Social'
  if (tag === 'referral') return 'Referral'

  const host = source?.toLowerCase() ?? domain ?? ''
  if (searchDomains.some((name) => host === name || host.endsWith(`.${name}`))
    || /^(?:[^.]+\.)*google\.(?:com|[a-z]{2}|(?:com|co)\.[a-z]{2})$/.test(host)) return 'Organic Search'
  if (socialDomains.some((name) => host === name || host.endsWith(`.${name}`))
    || /^(?:facebook|instagram|linkedin|reddit|twitter|youtube|tiktok)$/.test(host)) return 'Social'

  if (tagged) return 'Other'
  return domain ? 'Referral' : 'Direct / Unknown'
}
