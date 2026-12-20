import type { PropsWithChildren } from 'hono/jsx'
import type { Count } from './dashboard'
import { presets, type resolveDashboardRange } from './date-range'
import type { Site } from './sites'

const pageHeading = 'mt-4 mb-2 wrap-anywhere text-[clamp(2.15rem,6vw,4rem)] leading-[1.05]'
const eyebrow = 'font-mono text-xs tracking-[0.12em] text-primary uppercase'
const field = 'grid min-w-0 gap-1 font-mono text-xs'
const controls = 'my-4 grid gap-3 sm:flex sm:flex-wrap sm:items-end'
const panel = 'min-w-0 border-t border-base-300 py-4'

const description = 'Self-hostable website analytics powered by Cloudflare Workers.'
const socialImage = `https://og-image-rev.yehezgun.com/og?${new URLSearchParams({
  title: 'Hez Track',
  description,
  siteName: 'Hez Track',
})}`
const socialImageAlt = `Hez Track: ${description}`

export function Layout({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <html lang="en" data-theme="hez-track">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title} · Hez Track</title>
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Hez Track" />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={socialImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={socialImageAlt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={socialImage} />
        <meta name="twitter:image:alt" content={socialImageAlt} />
        <link rel="icon" href="/logo.svg" type="image/svg+xml" />
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body class="font-serif">{children}</body>
    </html>
  )
}

function Brand({ section }: { section: string }) {
  return (
    <p class={`${eyebrow} flex items-center gap-2`}>
      <img src="/logo.svg" alt="" width={24} height={24} class="shrink-0" />
      Hez Track / {section}
    </p>
  )
}

export function loginPage(error?: string) {
  return (
    <Layout title="Sign in">
      <main class="mx-auto mt-[9vh] max-w-[26rem] px-5 pt-8 pb-16">
        <Brand section="Owner access" />
        <h1 class={pageHeading}>Sign in</h1>
        {error && <ErrorAlert message={error} />}
        <form method="post" action="/login" class="mt-6 grid gap-4">
          <label class={field}>Username
            <input class="input w-full bg-base-200" name="username" autocomplete="username" maxlength={128} required />
          </label>
          <label class={field}>Password
            <input class="input w-full bg-base-200" name="password" type="password" autocomplete="current-password" maxlength={256} required />
          </label>
          <button class="btn btn-primary font-mono" type="submit">Sign in</button>
        </form>
      </main>
    </Layout>
  )
}

function ErrorAlert({ message }: { message: string }) {
  return <div role="alert" class="alert alert-error alert-soft my-4 sm:alert-horizontal">{message}</div>
}

function Counts({ title, label, rows }: { title: string; label: string; rows: Count[] }) {
  return (
    <section class={panel}>
      <h2 class="mb-3 text-xl font-bold">{title}</h2>
      {rows.length === 0 ? <p class="text-base-content/75">Nothing recorded in this date range.</p> : (
        <div class="overflow-x-auto">
          <table class="table table-sm font-mono">
            <thead>
              <tr><th scope="col">{label}</th><th scope="col" class="text-right">Count</th></tr>
            </thead>
            <tbody>{rows.map((row) => (
              <tr>
                <th scope="row" class="wrap-anywhere whitespace-normal font-normal">{row.label}</th>
                <td class="text-right tabular-nums">{row.count}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  )
}

type DashboardProps = {
  publicSiteEnabled: boolean
  sites: Site[]
  selected?: Site
  filter: ReturnType<typeof resolveDashboardRange>
  pageViews: Count[]
  events: Count[]
  trackerUrl: string
  error?: string
}

const utcTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

function DashboardFilters({ sites, selected, filter }: Pick<DashboardProps, 'sites' | 'filter'> & { selected: Site }) {
  const { preset, from, to, bounds } = filter
  return (
    <div class="my-5 flex flex-col items-start gap-4 font-mono text-xs lg:flex-row">
      <form method="get" action="/dashboard" class="flex w-full items-end gap-2 sm:w-auto" aria-label="Select site">
        <label class={`${field} flex-1`}>Site
          <select name="site" class="select w-full bg-base-200 sm:w-48">
            {sites.map((site) => <option value={site.id} selected={site.id === selected.id}>{site.name}</option>)}
          </select>
        </label>
        {preset ? <input type="hidden" name="range" value={preset} /> : (
          <>
            <input type="hidden" name="from" value={from} />
            <input type="hidden" name="to" value={to} />
          </>
        )}
        {sites.length > 1 && <button class="btn" type="submit">Switch</button>}
      </form>
      <section class="w-full min-w-0 lg:flex-1" aria-label="Time range">
        <h2 class="mb-1">Time range</h2>
        <div class="flex flex-wrap items-start gap-2">
          {presets.map(({ value, label }) => (
            <a class={`btn ${preset === value ? 'btn-primary' : 'bg-base-200'}`}
              href={`/dashboard?${new URLSearchParams({ site: selected.id, range: value })}`}
              aria-current={preset === value ? 'true' : undefined}>{label}</a>
          ))}
          <details class="contents open:[&::details-content]:basis-full" open={!preset}>
            <summary class={`btn ${preset ? 'bg-base-200' : 'btn-primary'}`}>Custom</summary>
            <form method="get" action="/dashboard" class="flex flex-wrap items-end gap-3" aria-label="Custom date range">
              <input type="hidden" name="site" value={selected.id} />
              <label class={field}>From (UTC)
                <input class="input w-full bg-base-200 sm:w-auto" type="date" name="from" value={from} required />
              </label>
              <label class={field}>Through (UTC)
                <input class="input w-full bg-base-200 sm:w-auto" type="date" name="to" value={to} required />
              </label>
              <button class="btn btn-primary" type="submit">Apply</button>
            </form>
          </details>
        </div>
        {bounds && <p class="mt-2 text-base-content/75">
          {preset ? `${utcTime.format(bounds.start)} – ${utcTime.format(bounds.endExclusive)} UTC` : `${from} through ${to} UTC`}
        </p>}
      </section>
    </div>
  )
}

export function dashboardPage({ sites, selected, filter, pageViews, events, trackerUrl, error, publicSiteEnabled }: DashboardProps) {
  const guide = publicSiteEnabled ? '/docs/quick-start' : 'https://github.com/yehezkielgunawan/hez-track/blob/main/docs/quick-start.md'
  const quickStart = <a class="link link-primary" href={guide}>Quick start guide</a>
  return (
    <Layout title="Analytics">
      <main class="mx-auto max-w-[70rem] px-5 pt-8 pb-16">
        <header class="flex items-center justify-between gap-4">
          <Brand section="Analytics" />
          <form method="post" action="/logout">
            <button class="btn btn-outline btn-sm font-mono" type="submit">Sign out</button>
          </form>
        </header>
        <h1 class={pageHeading}>{selected?.name ?? 'Your sites'}</h1>
        {selected && <p class="wrap-anywhere text-base-content/75">{selected.origin}</p>}
        {error && <ErrorAlert message={error} />}
        {selected && (
          <>
            <DashboardFilters sites={sites} selected={selected} filter={filter} />
            <div class="grid gap-4 md:grid-cols-2">
              <Counts title="Page views" label="Path" rows={pageViews} />
              <Counts title="Events" label="Name" rows={events} />
            </div>
            <details open={pageViews.length === 0 && events.length === 0} class={panel}>
              <summary class="cursor-pointer font-bold focus-visible:outline-2 focus-visible:outline-primary">Install tracker</summary>
              <p class="my-3 text-base-content/75">Copy this snippet into the head of your site. See the {quickStart} for an example.</p>
              <label class={field}>Tracking snippet
                <textarea class="textarea w-full resize-y bg-base-200" readonly rows={3}>{`<script defer src="${trackerUrl}" data-site="${selected.id}"></script>`}</textarea>
              </label>
            </details>
          </>
        )}
        <details open={!selected || Boolean(error)} class={panel}>
          <summary class="cursor-pointer font-bold focus-visible:outline-2 focus-visible:outline-primary">Register a site</summary>
          {!selected && (
            <p class="mt-3 text-base-content/75">New to Hez Track? Follow the {quickStart} to record your first page view.</p>
          )}
          <form method="post" action="/sites" class={controls}>
            <label class={field}>Name
              <input class="input w-full bg-base-200" name="name" placeholder="My website" maxlength={80} required />
            </label>
            <label class={field}>Origin
              <input class="input w-full bg-base-200" name="origin" type="url" placeholder="https://example.com" required />
            </label>
            <button class="btn font-mono" type="submit">Add site</button>
          </form>
        </details>
      </main>
    </Layout>
  )
}
