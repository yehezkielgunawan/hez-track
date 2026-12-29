# Quick start: record your first page view

You’ll need a running Hez Track instance, its owner login, and a website you can edit. If you still need an instance, deploy with [Docker](docker.md) or [Cloudflare](../README.md#deploy-to-cloudflare) first.

## 1. Register your website

Sign in to Hez Track, open **Register a site**, and enter a name and your website’s origin. For a page at `https://shop.example/pricing`, the origin is `https://shop.example`. Copy the scheme, hostname, and port if present; leave out the path, query string, and fragment. Use the address visitors actually load: `https://www.example.com` and `https://example.com` are different origins.

Select **Add site** to open the new site’s dashboard.

![The registration form filled with Example Shop and its HTTPS origin, outlined in green.](images/register-site.png)

*Use your own website’s origin in the highlighted form.*

## 2. Install the tracker

On the new site’s dashboard, open **Install tracker** and copy the entire **Tracking snippet** into the `<head>` of your website. If your site uses a shared layout, put it there once so it runs on every page you want to track. Publish the updated site.

Copy the snippet from your own dashboard: it contains your Hez Track hostname and the ID of the site you registered.

![The Example Shop dashboard with the Install tracker panel open and the Tracking snippet field visible.](images/install-tracker.png)

*Copy the full script tag, including its `src` and `data-site` attributes.*

## 3. Verify a page view

Open a page on the published site in a browser. Back in Hez Track, select the same site and a date range that includes the visit in UTC, then refresh the dashboard. The **Page views** total should increase, and **Top pages** should show the path you visited.

![The Example Shop dashboard showing one page view, a traffic chart, and one arrival from a tagged email campaign.](images/first-page-view.png)

*In this example, opening `/pricing` from a tagged newsletter adds one page view and one email arrival.*

## 4. Try a custom event

With the tracked site open and its tracker loaded, run this in that page’s browser console:

```js
window.hezTrack.track('signup')
```

Refresh Hez Track and look for `signup` under **Custom events**. To track a real signup, call the same function from your site after the signup succeeds.

## 5. Try a tagged link

Open a tagged URL in a fresh tab rather than following an internal link. Replace the example origin with your tracked site:

```text
https://shop.example/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=launch
```

Refresh the dashboard to see `newsletter` under **Top sources**, **Email** under **Traffic channels**, and `launch` under **Campaigns**. Untagged arrivals with no available referrer appear as **Direct / Unknown**. Keep personal data out of campaign tags.

Learn how to [read the dashboard](dashboard.md) or [tag and interpret traffic sources](traffic-sources.md).
See [Privacy and data collection](privacy.md) for what the tracker stores.

## If nothing appears

- **Check the registered origin.** It must match the address of the tracked page, including `http` versus `https`, `www`, and any non-default port.
- **Check the browser’s Network panel.** Reload the tracked page and look for `tracker.js` and a `POST` to `/api/collect` on your Hez Track hostname. A successful collection request returns `204`. If the script is missing or the request fails, confirm the published page uses the full snippet from the right site.
- **Check blocking rules.** If your website has a Content Security Policy, allow the Hez Track origin in both `script-src` and `connect-src`. Check whether a browser extension blocked the script or request.
- **Check the report filters.** Select the site you registered, include the current UTC date, and refresh the dashboard.

## If page views appear without a source

- **Direct / Unknown:** No external referrer or campaign tag was available. Browsers and apps can hide referrers; try a tagged link instead.
- **No campaign row:** Include a nonblank `utm_campaign` in the landing URL. Open it in a fresh tab, check that redirects keep the tags, and refresh the dashboard with the arrival in range.
- **Older traffic or internal navigation:** Older page views are not backfilled. Internal navigation and reloads are unsuitable for testing new arrivals.
