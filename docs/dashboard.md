# Understand the dashboard

Choose a site and time range to filter every chart and table. The dashboard uses UTC. Presets such as **24 hours** and **7 days** are rolling windows; a custom range includes both calendar dates.

## Summary cards

| Metric | What it counts |
|---|---|
| Page views | Recorded page loads and pathname changes |
| Custom events | Recorded named actions, such as `signup` |
| Referrals | Recorded arrivals with an external referring hostname, across all channels, including search and social |

Percentages compare the selected window with the immediately preceding window of the same length. For example, 120 views after a window with 100 views is a 20% increase. No percentage is shown if the previous count was zero, or for referrals if either period contains page views without attribution data.

## Charts and tables

- **Traffic overview:** Switch between **Page views** and **Events**. Short ranges use hourly or daily intervals; longer ranges can use weeks or groups of months. **Show exact values** lists each interval and its count, including zeros.
- **Top pages** and **Custom events:** See views by pathname and actions by event name.
- **Top sources** and **Traffic channels:** See each source or channel’s share of recorded arrivals.
- **Campaigns:** See arrivals grouped by campaign name, source, and medium. See [Traffic sources and campaigns](traffic-sources.md) for examples.

Older page views still appear in totals, trends, and page rankings. If they were collected before attribution was available, they are excluded from source and channel reports. Arrivals are not unique visitors or sessions.
