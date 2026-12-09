import type { PropsWithChildren } from 'hono/jsx'
import type { Count } from './dashboard'
import type { Site } from './sites'

function Layout({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title} · Hez Track</title>
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>{children}</body>
    </html>
  )
}

export function loginPage(error?: string) {
  return (
    <Layout title="Sign in">
      <main class="login">
        <p class="eyebrow">Hez Track / Owner access</p>
        <h1>Sign in</h1>
        {error && <p role="alert" class="error">{error}</p>}
        <form method="post" action="/login" class="stack">
          <label>Username
            <input name="username" autocomplete="username" maxlength={128} required />
          </label>
          <label>Password
            <input name="password" type="password" autocomplete="current-password" maxlength={256} required />
          </label>
          <button type="submit">Sign in</button>
        </form>
      </main>
    </Layout>
  )
}

function Counts({ title, label, rows }: { title: string; label: string; rows: Count[] }) {
  return (
    <section class="panel">
      <h2>{title}</h2>
      {rows.length === 0 ? <p class="muted">Nothing recorded in this date range.</p> : (
        <table>
          <thead><tr><th scope="col">{label}</th><th scope="col">Count</th></tr></thead>
          <tbody>{rows.map((row) => <tr><th scope="row">{row.label}</th><td>{row.count}</td></tr>)}</tbody>
        </table>
      )}
    </section>
  )
}

type DashboardProps = {
  sites: Site[]
  selected?: Site
  from: string
  to: string
  pageViews: Count[]
  events: Count[]
  trackerUrl: string
  error?: string
}

export function dashboardPage({ sites, selected, from, to, pageViews, events, trackerUrl, error }: DashboardProps) {
  return (
    <Layout title="Analytics">
      <main class="dashboard">
        <header>
          <p class="eyebrow">Hez Track / Analytics</p>
          <form method="post" action="/logout">
            <button class="secondary" type="submit">Sign out</button>
          </form>
        </header>
        <h1>{selected?.name ?? 'Your sites'}</h1>
        {selected && <p class="muted">{selected.origin}</p>}
        {error && <p role="alert" class="error">{error}</p>}
        {selected && (
          <>
            <form method="get" action="/dashboard" class="controls" aria-label="Filter analytics">
              <label>Site
                <select name="site">
                  {sites.map((site) => <option value={site.id} selected={site.id === selected.id}>{site.name}</option>)}
                </select>
              </label>
              <label>From (UTC)
                <input type="date" name="from" value={from} required />
              </label>
              <label>Through (UTC)
                <input type="date" name="to" value={to} required />
              </label>
              <button type="submit">Apply</button>
            </form>
            <div class="reports">
              <Counts title="Page views" label="Path" rows={pageViews} />
              <Counts title="Events" label="Name" rows={events} />
            </div>
            <details open={pageViews.length === 0 && events.length === 0} class="panel">
              <summary>Install tracker</summary>
              <p class="muted">Copy this snippet into the head of your site.</p>
              <label>Tracking snippet
                <textarea readonly rows={3}>{`<script defer src="${trackerUrl}" data-site="${selected.id}"></script>`}</textarea>
              </label>
            </details>
          </>
        )}
        <details open={!selected || Boolean(error)} class="panel">
          <summary>Register a site</summary>
          <form method="post" action="/sites" class="controls">
            <label>Name
              <input name="name" placeholder="My website" maxlength={80} required />
            </label>
            <label>Origin
              <input name="origin" type="url" placeholder="https://example.com" required />
            </label>
            <button type="submit">Add site</button>
          </form>
        </details>
      </main>
    </Layout>
  )
}
