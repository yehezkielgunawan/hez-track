import { DashboardImage, PublicLayout, repository } from '../layout'

export const guides = [
  { path: '/docs/deployment', title: 'Deploy to Cloudflare', content: Deployment },
  { path: '/docs/quick-start', title: 'Record your first page view', content: QuickStart },
  { path: '/docs/events', title: 'Track custom events', content: Events },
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
    </>
  )
}

function QuickStart() {
  return (
    <>
      <p>Start with a <a class={link} href="/docs/deployment">running instance</a> and a website you can edit.</p>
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
    </>
  )
}
