# Quick start: record your first page view

You’ll need a running Hez Track instance, its owner login, and a website you can edit. If you still need an instance, follow [Deploy to Cloudflare](../README.md#deploy-to-cloudflare) first.

## 1. Register your website

Sign in to Hez Track, open **Register a site**, and enter a name and your website’s origin. For a page at `https://shop.example/pricing`, the origin is `https://shop.example`. Copy the scheme, hostname, and port if present; leave out the path, query string, and fragment. Use the address visitors actually load: `https://www.example.com` and `https://example.com` are different origins.

Select **Add site** to open the new site’s dashboard.

![The registration form filled with Example Shop and its HTTPS origin, outlined in green.](images/register-site.png)

*Use your own website’s origin in the highlighted form.*

## 2. Install the tracker

On the new site’s dashboard, open **Install tracker** and copy the entire **Tracking snippet** into the `<head>` of your website. If your site uses a shared layout, put it there once so it runs on every page you want to track. Publish the updated site.

Copy the snippet from your own dashboard: it contains your Hez Track hostname and the ID of the site you registered.

![The Example Shop dashboard with the Tracking snippet field outlined in green.](images/install-tracker.png)

*Copy the full script tag, including its `src` and `data-site` attributes.*

## 3. Verify a page view

Open a page on the published site in a browser. Back in Hez Track, select the same site and a date range that includes today in UTC, then refresh the dashboard. **Page views** should show the path you visited.

![The Page views table with a highlighted row showing one view for the pricing path.](images/first-page-view.png)

*In this example, opening `/pricing` adds one page view for that path.*

## 4. Try a custom event

With the tracked site open and its tracker loaded, run this in that page’s browser console:

```js
window.hezTrack.track('signup')
```

Refresh Hez Track and look for `signup` in the **Events** table. To track a real signup, call the same function from your site after the signup succeeds.

## If nothing appears

- **Check the registered origin.** It must match the address of the tracked page, including `http` versus `https`, `www`, and any non-default port.
- **Check the browser’s Network panel.** Reload the tracked page and look for `tracker.js` and a `POST` to `/api/collect` on your Hez Track hostname. A successful collection request returns `204`. If the script is missing or the request fails, confirm the published page uses the full snippet from the right site.
- **Check blocking rules.** If your website has a Content Security Policy, allow the Hez Track origin in both `script-src` and `connect-src`. Check whether a browser extension blocked the script or request.
- **Check the report filters.** Select the site you registered, include the current UTC date, and refresh the dashboard.
