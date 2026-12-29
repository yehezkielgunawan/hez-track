# Privacy and data collection

Hez Track stores analytics in your Docker volume (SQLite) or your Cloudflare account (D1).

## What the tracker stores

- **Every record:** the registered site, pathname, record type, and collection time.
- **Custom events:** the event name, such as `signup`.
- **Page views:** whether the view was an arrival. For arrivals, Hez Track also records the external referring hostname and any available [supported UTM values](traffic-sources.md).

The tracker does not store visitor IP addresses, full referring URLs, URL fragments, or query parameters other than the supported UTM tags. Keep personal information out of paths, event names, and campaign tags.

## Cookies and attribution

The tracker does not set visitor cookies or assign visitor IDs. The owner dashboard uses a separate sign-in cookie. The tracker does not connect later page views or custom events to an arrival, so the arrival reports cannot identify unique visitors or sessions.

Browsers and apps can withhold a referrer, and older records have no attribution to recover. Infrastructure logging, if enabled on your deployment, is separate from the analytics records.
