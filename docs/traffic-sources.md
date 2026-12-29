# Traffic sources and campaigns

Hez Track records an arrival when a page loads from an external site or has no known referrer. It reads supported UTM tags on that landing URL. Same-host navigation, in-app path changes, and reloads or history restores identified by the browser do not add arrivals.

## Tag links you share

```text
https://shop.example/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=launch
```

| Parameter | Purpose |
|---|---|
| `utm_source` | Where you shared the link, such as `newsletter` |
| `utm_medium` | The channel, such as `email`, `social`, or `cpc` |
| `utm_campaign` | The campaign name; required for a row in **Campaigns** |
| `utm_term` and `utm_content` | Optional keyword or creative labels; collected but not shown as separate dashboard breakdowns |

Test a tagged link in a fresh tab. The example shows `newsletter` under **Top sources**, **Email** under **Traffic channels**, and `launch` under **Campaigns**.

## How sources and channels are assigned

**Top sources** uses `utm_source` first, then the external referring hostname. An arrival with other UTM tags but neither source signal is listed as **Unspecified campaign source**.

**Traffic channels** uses a recognized `utm_medium` first. Otherwise, Hez Track checks the source tag, or the referring hostname if there is no source tag, for known search and social sites. Unclassified tagged traffic goes to **Other**. Untagged traffic with an external referrer goes to **Referral** if no more specific channel matches.

**Direct / Unknown** means no external referrer or campaign tags were available. It can include typed addresses, bookmarks, and links from browsers or apps that hide the referrer.

Keep personal data out of your tags. See [Privacy and data collection](privacy.md) for what the tracker stores.
