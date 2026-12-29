# <img src="./src/logo.svg" alt="" width="32" height="32"> Hez Track

Hez Track is a self-hostable website analytics app. See which pages people visit, which events they trigger, and where they come from. Compare traffic over time and measure tagged campaigns without visitor cookies.

Choose where to run Hez Track:

- [Docker Compose with SQLite](docs/docker.md) runs on a single host and keeps your data in a persistent volume. No Cloudflare account is required.
- [Cloudflare Workers with D1](#deploy-to-cloudflare) runs in your Cloudflare account.

Already running Hez Track? Follow the [Quick start guide](docs/quick-start.md) to record your first page view.

<details>
<summary>Preview the analytics dashboard</summary>

![Example Shop dashboard showing page view trends, traffic sources and channels, top pages, and campaigns.](docs/images/first-page-view.png)

</details>

## Optional public website

By default, `/` redirects to `/dashboard` and `/docs` and its subpages return 404. To serve the landing page and guides, set `PUBLIC_SITE_ENABLED=true` in the Compose `.env` or run `export PUBLIC_SITE_ENABLED=true` before starting local development or deploying the Worker. Only the exact value `true` enables the site. Recreate the container or redeploy the Worker after changing it.

The public pages show example screenshots. Your dashboard still requires sign-in. Its Quick Start link opens `/docs/quick-start` when enabled and the GitHub guide otherwise.

## Deploy to Cloudflare

To deploy with a custom domain, export `WORKER_HOSTNAME` with a hostname in your Cloudflare account, for example `export WORKER_HOSTNAME=analytics.example.com`. Leave it unset if you don't need a custom domain.

1. Install dependencies and sign in to Cloudflare:

   ```sh
   pnpm install
   pnpm exec cf auth login
   ```

2. Create a D1 database once and keep its ID. For a command-line deployment, export that ID and apply the migrations:

   ```sh
   pnpm exec cf d1 create --name hez-track
   export D1_DATABASE_ID=YOUR_D1_DATABASE_ID
   pnpm exec cf d1 migrations apply "$D1_DATABASE_ID"
   ```

3. Generate a strong random owner password with your password manager, and save it there. To generate the salted hash, run the following from Bash or Zsh and paste the password when prompted. The input is hidden.

   ```sh
   printf 'Owner password: '
   IFS= read -rs owner_password
   printf '\n'
   printf '%s' "$owner_password" | node -e '
     const { pbkdf2Sync, randomBytes } = require("node:crypto")
     const salt = randomBytes(16)
     const hash = pbkdf2Sync(require("node:fs").readFileSync(0), salt, 100000, 32, "sha256")
     console.log(`${salt.toString("hex")}:${hash.toString("hex")}`)
   '
   unset owner_password
   ```

   Put your chosen username and the resulting hash in `.env`, which is ignored by Git. Use a hash here, never the password itself:

   ```dotenv
   OWNER_USERNAME=your-owner-username
   OWNER_PASSWORD_HASH=paste-the-salt-and-hash-here
   ```

4. Deploy and open `/login` on the Worker URL:

   ```sh
    pnpm run deploy --no-provision --secrets-file .env
   ```

Keep the same D1 ID on future deployments. If you change the owner credentials and need to revoke all existing sessions immediately, delete the rows from `owner_sessions` in D1; otherwise sessions expire after seven days.

### Deploy from GitHub Actions

The **Checks** workflow runs tests, type checking, and a build on pull requests without Cloudflare credentials. To enable the manual production release:

1. In GitHub, create a `production` environment and allow deployments from the default branch only.
2. Add these **environment variables**:
   - `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID.
   - `D1_DATABASE_ID`: the existing production D1 database ID. The workflow uses it for both migrations and the Worker binding.
   - `WORKER_HOSTNAME` (optional): the production custom hostname, such as `hez-track.yehezgun.com`.
   - `PUBLIC_SITE_ENABLED` (optional): set to `true` to publish the landing page and documentation.
   - `WORKER_LEGACY_HOSTNAME` (optional): a previous hostname to keep serving during a migration. Remove this variable and redeploy after existing tracker snippets have moved, then verify the old hostname is detached.
3. Add these **environment secrets**:
   - `CLOUDFLARE_API_TOKEN`: an account-scoped token with permission to edit Workers scripts and D1.
   - `OWNER_USERNAME`: the Hez Track login name you chose.
   - `OWNER_PASSWORD_HASH`: the salted hash generated above, not your password.
4. On the default branch, open **Actions → Deploy to Cloudflare → Run workflow**. The release reruns the checks, applies pending D1 migrations, and then deploys the Worker.

A migration failure stops the release. If deployment fails after a migration succeeds, the previous Worker can still be serving traffic against the migrated database. Keep production migrations compatible with that Worker.

### Upgrade an existing instance

Keep your existing Worker and D1 database. If you use the [Deploy to Cloudflare workflow](#deploy-from-github-actions), it applies pending migrations before deploying the Worker. For a manual upgrade, update your checkout and set `D1_DATABASE_ID` to the existing database ID. Then run this command before deploying:

```sh
pnpm exec cf d1 migrations apply "$D1_DATABASE_ID"
```

`0002_traffic_attribution.sql` adds fields without rewriting older page views. Those views remain in totals, trends, and **Top pages**, but have no attribution to backfill. Existing tracker snippets do not need to change.

## Track a website

Sign in, register a site using its exact origin (for example, `https://example.com`), and copy the snippet shown in the dashboard into the site's `<head>`:

```html
<script defer src="https://YOUR-ANALYTICS-HOST/tracker.js" data-site="YOUR-SITE-ID"></script>
```

Initial loads and pathname changes in single-page apps are tracked automatically. For a custom event, call `window.hezTrack?.track('signup')` after the script loads. Visit your site, trigger the event, then refresh the dashboard to see both counts. If the site sets a Content Security Policy, allow the Hez Track origin in `script-src` and `connect-src`.

The tracker sends the pathname. On an arrival it can also send the external referring hostname and these campaign parameters: `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, and `utm_content`. It does not use visitor cookies or collect IP addresses, full referrer URLs, other query parameters, or fragments. Avoid personal data in paths, event names, and UTM values. The collector is public: the site ID and browser origin check help route and filter data, but do not prevent a non-browser client from submitting fabricated events.

See [Privacy and data collection](docs/privacy.md) for the full list of stored fields and how the owner sign-in cookie differs from visitor tracking.

### Read the dashboard

The site and UTC date filters apply to the summary cards, page view and event trends, source and channel charts, and ranked tables. Summary cards compare against the immediately preceding window of the same length when a comparison is available.

See [Understand the dashboard](docs/dashboard.md) for the metrics and [Traffic sources and campaigns](docs/traffic-sources.md) for UTM examples.

An arrival is a page load with an external referrer or without a known referrer. Campaign tags take precedence when available. Same-host navigation, SPA route changes, and browser-reported reloads and history restores do not count as new arrivals. **Direct / Unknown** includes untagged arrivals from browsers or apps that hide the referrer. These counts are not sessions or unique visitors.

## Local development

Use Node.js 26 LTS and pnpm 12.23.0 to match CI. If you use nvm, run `nvm install` from the repository root to use the version in `.nvmrc`. Put local owner credentials in `.env`, export a D1 ID, and run:

```sh
export D1_DATABASE_ID=YOUR_D1_DATABASE_ID
pnpm exec cf d1 migrations apply "$D1_DATABASE_ID" --local
pnpm run dev
```

`--local` applies the schema only to the local database. To run the same checks as CI and inspect the login route:

```sh
pnpm test
pnpm run test:node
pnpm run typecheck
pnpm run build
pnpm exec hono request /login
```
