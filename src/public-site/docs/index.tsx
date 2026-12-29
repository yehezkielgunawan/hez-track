import { DashboardImage, PublicLayout, repository } from '../layout'

export const guides = [
  { path: '/docs/deployment', title: 'Deploy to Cloudflare', content: Deployment },
  { path: '/docs/docker', title: 'Deploy with Docker', content: Docker },
  { path: '/docs/quick-start', title: 'Record your first page view', content: QuickStart },
  { path: '/docs/dashboard', title: 'Understand the dashboard', content: Dashboard },
  { path: '/docs/traffic-sources', title: 'Traffic sources and campaigns', content: TrafficSources },
  { path: '/docs/events', title: 'Track custom events', content: Events },
  { path: '/docs/privacy', title: 'Privacy and data collection', content: Privacy },
  { path: '/docs/troubleshooting', title: 'Troubleshooting', content: Troubleshooting },
]

const heading = 'mt-9 font-serif text-2xl'
const link = 'link link-primary underline-offset-4'
const code = 'overflow-x-auto rounded-lg bg-base-200 p-4 text-sm'

export function docsPage(guide?: typeof guides[number]) {
  const title = guide?.title ?? 'Documentation'
  return (
    <PublicLayout title={title}>
      {guide && <a class="link link-hover text-sm text-primary" href="/docs">← All guides</a>}
      <h1 class="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
      {guide ? (
        <article class="mt-6 space-y-4 leading-7 wrap-anywhere">{guide.content()}</article>
      ) : (
        <ul class="mt-8 divide-y divide-base-300">
          {guides.map(({ path, title }) => (
            <li><a class="link link-hover link-primary flex justify-between gap-4 py-5 text-lg" href={path}>
              {title}<span aria-hidden="true">→</span>
            </a></li>
          ))}
        </ul>
      )}
    </PublicLayout>
  )
}

function Docker() {
  return (
    <>
      <p>Clone the <a class={link} href={repository}>repository</a> on a server with Docker Compose v2.
        Copy <code>.env.example</code> to <code>.env</code> and set <code>OWNER_USERNAME</code> and{' '}
        <code>OWNER_PASSWORD_HASH</code> using the <a class={link} href={`${repository}/blob/main/docs/docker.md`}>password instructions</a>.</p>
      <pre class={code}><code>docker compose up -d --build</code></pre>
      <p>Open <code>http://localhost:3000/login</code>. For public tracking, put an HTTPS reverse proxy
        in front of the app and set <code>PUBLIC_ORIGIN</code> to your external origin without a trailing slash.
        Run <code>docker compose up -d</code> again and <a class={link} href="/docs/quick-start">register your site</a>.</p>
      <p>SQLite stores your data in the <code>analytics</code> volume. Back it up before rebuilding.
        The container applies pending migrations on startup.</p>
    </>
  )
}

function Deployment() {
  return (
    <>
      <p>Hez Track uses one Worker and one D1 database in your Cloudflare account.
        Clone the <a class={link} href={repository}>repository</a> and open it with Node.js 26 LTS and pnpm 12.23.0 installed.</p>
      <h2 class={heading}>1. Create the database</h2>
      <pre class={code}><code>{`pnpm install
pnpm exec cf auth login
pnpm exec cf d1 create --name hez-track`}</code></pre>
      <p>Replace <code>YOUR_D1_DATABASE_ID</code> below with the ID you received. Reuse it for future deployments.</p>
      <pre class={code}><code>{`export D1_DATABASE_ID=YOUR_D1_DATABASE_ID
pnpm exec cf d1 migrations apply "$D1_DATABASE_ID"`}</code></pre>
      <h2 class={heading}>2. Set up the owner account</h2>
      <p>Choose a username and save a strong password in your password manager. Run the{' '}
        <a class={link} href={`${repository}#deploy-to-cloudflare`}>password hashing command in the README</a>.
        Put the username and the resulting hash in <code>.env</code>. Keep the password itself out of the file.</p>
      <pre class={code}><code>{`OWNER_USERNAME=your-owner-username
OWNER_PASSWORD_HASH=paste-the-salt-and-hash-here`}</code></pre>
      <h2 class={heading}>3. Deploy the Worker</h2>
      <p>To include this public website and its guides, run <code>export PUBLIC_SITE_ENABLED=true</code> before deploying.
        By default, the home page redirects to the dashboard.</p>
      <pre class={code}><code>pnpm run deploy --no-provision --secrets-file .env</code></pre>
      <p>Open <code>/login</code> on your new Worker URL, sign in, then{' '}
        <a class={link} href="/docs/quick-start">record your first page view</a>.</p>
      <h2 class={heading}>Upgrade an existing instance</h2>
      <p>Keep the same Worker and D1 database. If you deploy through GitHub Actions, run{' '}
        <a class={link} href={`${repository}/actions/workflows/deploy.yml`}>Deploy to Cloudflare</a> on the default branch.
        The workflow applies pending migrations before deploying the Worker.</p>
      <p>For a manual deployment, update your checkout, set <code>D1_DATABASE_ID</code> to your existing database ID,
        and run this command before deploying:</p>
      <pre class={code}><code>{'pnpm exec cf d1 migrations apply "$D1_DATABASE_ID"'}</code></pre>
      <p>The traffic attribution migration adds fields without rewriting existing page views.
        Earlier records remain in the dashboard but have no traffic sources to backfill. Installed snippets do not need to change.</p>
    </>
  )
}

function QuickStart() {
  return (
    <>
      <p>Start with a website you can edit and Hez Track running on{' '}
        <a class={link} href="/docs/docker">Docker</a> or <a class={link} href="/docs/deployment">Cloudflare</a>.</p>
      <h2 class={heading}>1. Register your website</h2>
      <p>Sign in to your dashboard, open <strong>Register a site</strong> and enter a name and the exact origin visitors use.
        For <code>https://shop.example/pricing</code>, enter <code>https://shop.example</code>. Select <strong>Add site</strong>.</p>
      <img class="rounded-lg border border-base-300" src="/docs/screenshots/register-site.png" width={1040} height={403}
        alt="Example Shop registration with its HTTPS origin." />
      <h2 class={heading}>2. Install the tracker</h2>
      <p>Open <strong>Install tracker</strong>. Copy the full snippet from your dashboard into the{' '}
        <code>&lt;head&gt;</code> of your shared layout and publish the site. The snippet includes your hostname and site ID.</p>
      <img class="rounded-lg border border-base-300" src="/docs/screenshots/install-tracker.png" width={1040} height={600}
        alt="Example Shop dashboard with the Install tracker panel open and the tracking snippet visible." />
      <h2 class={heading}>3. Check the dashboard</h2>
      <p>Visit a published page, then refresh the dashboard with the visit’s UTC date in range.
        The <strong>Page views</strong> total should increase and the path should appear under <strong>Top pages</strong>.</p>
      <DashboardImage />
      <p>If the table is empty, <a class={link} href="/docs/troubleshooting">check the installation</a>.
        Otherwise, try <a class={link} href="/docs/events">tracking a custom event</a>.</p>
      <h2 class={heading}>4. Try a tagged link</h2>
      <p>Open a tagged link to your site in a fresh tab. Replace the example origin with your own:</p>
      <pre class={code}><code>https://shop.example/pricing?utm_source=newsletter&amp;utm_medium=email&amp;utm_campaign=launch</code></pre>
      <p>Refresh the dashboard to see <code>newsletter</code> under <strong>Top sources</strong>, <strong>Email</strong> under{' '}
        <strong>Traffic channels</strong>, and <code>launch</code> under <strong>Campaigns</strong>. If an untagged arrival
        has no available referrer, it appears as <strong>Direct / Unknown</strong>. Keep personal data out of campaign tags.</p>
      <p><a class={link} href="/docs/dashboard">Learn how to read the dashboard</a> or{' '}
        <a class={link} href="/docs/traffic-sources">see how traffic sources are assigned</a>.</p>
      <p>See <a class={link} href="/docs/privacy">Privacy and data collection</a> for what the tracker stores.</p>
    </>
  )
}

function Dashboard() {
  return (
    <>
      <p>Choose a site and a time range to filter every chart and table. The dashboard uses UTC. Presets such as
        <strong> 24 hours</strong> and <strong>7 days</strong> are rolling windows; a custom range includes both calendar dates.</p>
      <h2 class={heading}>Read the summary cards</h2>
      <ul class="list-disc space-y-2 ps-5">
        <li><strong>Page views:</strong> recorded page loads and pathname changes.</li>
        <li><strong>Custom events:</strong> recorded named actions, such as <code>signup</code>.</li>
        <li><strong>Referrals:</strong> recorded arrivals with an external referring hostname, across all channels.
          This can include search and social arrivals as well as the Referral channel.</li>
      </ul>
      <p>Percentages compare the selected window with the immediately preceding window of the same length.
        For example, 120 views after a period with 100 views is a 20% increase. No percentage is shown if the previous
        count was zero, or for referrals if either period contains page views without attribution data.</p>
      <h2 class={heading}>Read the charts and tables</h2>
      <p>Switch between <strong>Page views</strong> and <strong>Events</strong> in <strong>Traffic overview</strong>.
        Short ranges use hourly or daily intervals; longer ranges can use weeks or groups of months.
        Open <strong>Show exact values</strong> to see counts for each interval, including zeros.</p>
      <p><strong>Top pages</strong> groups views by pathname; <strong>Custom events</strong> groups actions by name.
        <strong> Top sources</strong> and <strong>Traffic channels</strong> show shares of recorded arrivals,
        and <strong>Campaigns</strong> groups arrivals by campaign name, source, and medium.
        See <a class={link} href="/docs/traffic-sources">Traffic sources and campaigns</a> for examples.</p>
      <DashboardImage />
      <p>Older page views still appear in totals, trends, and page rankings. If they were collected before attribution
        was available, they are excluded from source and channel reports. Arrivals are not unique visitors or sessions.</p>
    </>
  )
}

function TrafficSources() {
  return (
    <>
      <p>Hez Track records an arrival when a page loads from an external site or has no known referrer.
        It also reads supported UTM tags on that landing URL. Same-host navigation, in-app path changes, and reloads
        or history restores identified by the browser still count as page views when tracked, but do not add arrivals.</p>
      <h2 class={heading}>Tag links you share</h2>
      <pre class={code}><code>https://shop.example/pricing?utm_source=newsletter&amp;utm_medium=email&amp;utm_campaign=launch</code></pre>
      <ul class="list-disc space-y-2 ps-5">
        <li><code>utm_source</code> identifies where you shared the link, such as <code>newsletter</code>.</li>
        <li><code>utm_medium</code> describes the channel, such as <code>email</code>, <code>social</code>, or <code>cpc</code>.</li>
        <li><code>utm_campaign</code> names the campaign. Include it to see a row in <strong>Campaigns</strong>.</li>
        <li><code>utm_term</code> and <code>utm_content</code> are optional keyword or creative labels. They are collected
          but not shown as separate dashboard breakdowns.</li>
      </ul>
      <p>Test a tagged link in a fresh tab. The example shows <code>newsletter</code> in <strong>Top sources</strong>,
        <strong> Email</strong> in <strong>Traffic channels</strong>, and <code>launch</code> in <strong>Campaigns</strong>.</p>
      <h2 class={heading}>How sources and channels are assigned</h2>
      <p><strong>Top sources</strong> uses <code>utm_source</code> first, then the external referring hostname.
        An arrival with other UTM tags but neither source signal is listed as <strong>Unspecified campaign source</strong>.</p>
      <p><strong>Traffic channels</strong> uses a recognized <code>utm_medium</code> first. Otherwise, it checks the
        source tag, or the referring hostname if there is no source tag, for known search and social sites.
        Unclassified tagged traffic goes to <strong>Other</strong>. Untagged traffic with an external referrer
        goes to <strong>Referral</strong> if no more specific channel matches.</p>
      <p><strong>Direct / Unknown</strong> means no external referrer or campaign tags were available. It can include
        typed addresses, bookmarks, and links from browsers or apps that hide the referrer.</p>
      <p>Keep personal data out of your tags. See <a class={link} href="/docs/privacy">what the tracker stores</a>.</p>
    </>
  )
}

function Events() {
  return (
    <>
      <p>Hez Track counts page loads and changes to the URL path automatically. Use a named event for actions
        like a successful signup that might happen without a page change.</p>
      <h2 class={heading}>Send a test event</h2>
      <p>After <a class={link} href="/docs/quick-start">installing the tracker</a>, open your published website
        and run this in the browser console once the page has loaded:</p>
      <pre class={code}><code>window.hezTrack.track('signup')</code></pre>
      <p>Refresh your dashboard and look for <code>signup</code> under <strong>Custom events</strong>.</p>
      <h2 class={heading}>Count real signups</h2>
      <p>Call <code>window.hezTrack?.track('signup')</code> after the signup succeeds.
        Use the same name each time so the counts stay together. Leave names, emails and other personal details out of events and paths.</p>
    </>
  )
}

function Privacy() {
  return (
    <>
      <p>Hez Track stores analytics in your Docker volume (SQLite) or your Cloudflare account (D1).</p>
      <h2 class={heading}>What the tracker stores</h2>
      <ul class="list-disc space-y-2 ps-5">
        <li>For each record: the registered site, pathname, record type, and collection time.</li>
        <li>For a custom event: its name, such as <code>signup</code>.</li>
        <li>For a page view: whether it was an arrival, and for arrivals the external referring hostname and any
          supported <a class={link} href="/docs/traffic-sources">UTM values</a> that are available.</li>
      </ul>
      <p>The tracker does not store visitor IP addresses, full referring URLs, URL fragments, or query parameters
        other than the supported UTM tags. Keep personal information out of paths, event names, and campaign tags.</p>
      <h2 class={heading}>Cookies and attribution</h2>
      <p>The tracker does not set visitor cookies or assign visitor IDs. The owner dashboard uses a separate
        sign-in cookie. The tracker does not connect later page views or custom events to an arrival, so the arrival
        reports cannot identify unique visitors or sessions.</p>
      <p>Browsers and apps can withhold a referrer, and older records have no attribution to recover.
        Infrastructure logging, if enabled on your deployment, is separate from the analytics records.</p>
    </>
  )
}

function Troubleshooting() {
  return (
    <>
      <p>If a visit is missing, check the selected site and make sure the dashboard date range includes today in UTC.</p>
      <h2 class={heading}>Check the site origin</h2>
      <p>Match the published address exactly, including the protocol, hostname and any non-default port.
        For example, <code>www.example.com</code> and <code>example.com</code> are different hosts.</p>
      <h2 class={heading}>Inspect the requests</h2>
      <p>Open the browser’s Network panel on the tracked site and reload. Look for <code>tracker.js</code> and a{' '}
        <code>POST</code> to <code>/api/collect</code> on your Hez Track host. A successful request returns <code>204</code>.
        If either request is missing, compare the published snippet with the one in <strong>Install tracker</strong>.</p>
      <h2 class={heading}>Check blocking rules</h2>
      <p>Check whether a browser extension blocked the request. If your website uses a Content Security Policy,
        allow your Hez Track origin in both <code>script-src</code> and <code>connect-src</code>.</p>
      <h2 class={heading}>Page views show up, but the source is missing</h2>
      <ul class="list-disc space-y-2 ps-5">
        <li><strong>Direct / Unknown:</strong> the tracker had neither an external referrer nor a campaign tag.
          Browsers and apps can hide referrers. Try a tagged link to test attribution without a referrer.</li>
        <li><strong>No campaign row:</strong> include a nonblank <code>utm_campaign</code> in the landing URL.
          Open the link in a fresh tab, check that redirects keep the tags, and refresh the dashboard with the arrival in range.</li>
        <li><strong>Older traffic:</strong> page views collected before the attribution update will not show in
          acquisition reports. Internal navigation and reloads are also unsuitable for testing new arrivals.</li>
      </ul>
      <p>See <a class={link} href="/docs/traffic-sources">Traffic sources and campaigns</a> for a tagged URL you can try.</p>
    </>
  )
}
