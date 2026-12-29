import type { Analytics, Campaign, Comparison, Count } from '../analytics'
import { TrafficChart, type Metric } from './traffic-chart'

const number = new Intl.NumberFormat('en-US')
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })
const changeFormat = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' })
const panel = 'card card-border min-w-0 bg-base-200 p-4 sm:p-5'
const quiet = 'text-sm text-base-content/70'
const noArrivals = 'No arrivals recorded in this date range.'
const channelColors = {
  'Organic Search': 'text-primary',
  Social: 'text-[#765687]',
  Email: 'text-[#4c8064]',
  Paid: 'text-[#9b641f]',
  Referral: 'text-[#3e7188]',
  'Direct / Unknown': 'text-base-content/55',
  Other: 'text-error',
}

function Stat({ label, metric, detail }: { label: string; metric: Comparison; detail?: string }) {
  return (
    <div class="stats rounded-box border border-base-300 bg-base-200">
      <div class="stat gap-1 px-4 py-4 sm:px-5">
        <div class="stat-title whitespace-normal">{label}</div>
        <div class="stat-value wrap-anywhere font-mono text-2xl tracking-tight whitespace-normal tabular-nums sm:text-3xl">{number.format(metric.count)}</div>
        <div class="stat-desc mt-1 whitespace-normal">
          {metric.change === null ? (detail ?? 'No comparable prior count') : (
            <>
              <span class={metric.change > 0 ? 'font-semibold text-success-content' : metric.change < 0 ? 'font-semibold text-error' : 'font-semibold'}>
                {changeFormat.format(metric.change / 100)}
              </span>{' vs. previous period'}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Ranking({ title, label, rows, arrivals }: { title: string; label: string; rows: Count[]; arrivals?: number }) {
  const showAll = rows.length > 8
  const renderRows = (items: Count[]) => (
    <table class="table table-sm table-fixed" aria-label={title}>
      <thead><tr><th scope="col">{label}</th><th scope="col" class="w-28 text-right">{arrivals ? 'Arrivals' : 'Count'}</th></tr></thead>
      <tbody>{items.map((row) => (
        <tr>
          <th scope="row" class="wrap-anywhere whitespace-normal font-normal">
            {row.label}
            <svg aria-hidden="true" viewBox="0 0 100 4" preserveAspectRatio="none" class="mt-1.5 block h-1 w-full rounded-full">
              <rect width="100" height="4" class="fill-base-300" />
              <rect width={100 * row.count / (arrivals ?? rows[0].count)} height="4" class="fill-primary" />
            </svg>
          </th>
          <td class="text-right font-mono tabular-nums">
            {number.format(row.count)}
            {arrivals && <span class="block text-xs text-base-content/70">{percent.format(row.count / arrivals)}</span>}
          </td>
        </tr>
      ))}</tbody>
    </table>
  )
  return (
    <section class={panel}>
      <h2 class="card-title mb-2">{title}</h2>
      {rows.length === 0 ? <p class={quiet}>{arrivals === undefined ? 'Nothing recorded in this date range.' : noArrivals}</p> : (
        <>
          {renderRows(rows.slice(0, 8))}
          {showAll && <details class="mt-3">
            <summary class="cursor-pointer text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary">Show {number.format(rows.length - 8)} more</summary>
            {renderRows(rows.slice(8))}
          </details>}
        </>
      )}
    </section>
  )
}

function Channels({ rows, arrivals }: { rows: Analytics['channels']; arrivals: number }) {
  let offset = 0
  return (
    <section class={panel}>
      <h2 class="card-title mb-3">Traffic channels</h2>
      {arrivals === 0 ? <p class={quiet}>{noArrivals}</p> : (
        <div class="flex flex-wrap items-center gap-5">
          <div class="relative mx-auto size-32 shrink-0" aria-hidden="true">
            <svg viewBox="0 0 100 100" class="size-full -rotate-90" fill="none">
              {rows.map(({ label, count }) => {
                const length = 100 * count / arrivals
                const segment = <circle cx="50" cy="50" r="42" pathLength="100" stroke-width="12"
                  stroke-dasharray={`${length} ${100 - length}`} stroke-dashoffset={-offset} class={`stroke-current ${channelColors[label]}`} />
                offset += length
                return segment
              })}
            </svg>
            <div class="absolute inset-0 grid content-center text-center">
              <span class="font-mono font-semibold tabular-nums">{number.format(arrivals)}</span>
              <span class="text-xs text-base-content/70">arrivals</span>
            </div>
          </div>
          <ul class="min-w-50 flex-1 space-y-2 text-sm">
            {rows.map(({ label, count }) => (
              <li class="flex items-baseline gap-2">
                <span aria-hidden="true" class={`size-2 shrink-0 rounded-full bg-current ${channelColors[label]}`} />
                <span class="flex-1">{label}</span>
                <span class="font-mono tabular-nums">{number.format(count)}</span>
                <span class="w-14 text-right font-mono text-xs text-base-content/70 tabular-nums">{percent.format(count / arrivals)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function Campaigns({ rows }: { rows: Campaign[] }) {
  return (
    <section class={panel}>
      <h2 class="card-title mb-2">Campaigns</h2>
      {rows.length === 0 ? <p class={quiet}>No named campaigns recorded in this date range.</p> : (
        <table class="table table-sm table-fixed" aria-label="Campaign arrivals">
          <thead><tr>
            <th scope="col">Campaign</th><th scope="col">Source</th><th scope="col">Medium</th>
            <th scope="col" class="w-18 text-right sm:w-28">Arrivals</th>
          </tr></thead>
          <tbody>{rows.map(({ name, source, medium, count }) => (
            <tr>
              <th scope="row" class="wrap-anywhere whitespace-normal font-normal">{name}</th>
              <td class="wrap-anywhere">{source ?? '—'}</td><td class="wrap-anywhere">{medium ?? '—'}</td>
              <td class="text-right font-mono tabular-nums">{number.format(count)}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </section>
  )
}

export function DashboardAnalytics({ analytics, metric, pageViewsHref, eventsHref }: {
  analytics: Analytics
  metric: Metric
  pageViewsHref: string
  eventsHref: string
}) {
  const { totals, trend, sources, channels, arrivals, pages, events, campaigns, unavailable } = analytics
  return (
    <div class="mb-6 grid gap-4">
      <section class="grid gap-3 sm:grid-cols-3" aria-label="Summary">
        <Stat label="Page views" metric={totals.pageViews} />
        <Stat label="Custom events" metric={totals.events} />
        <Stat label="Referrals" metric={totals.referrals} detail="Arrivals with an external referrer · no comparison" />
      </section>
      <TrafficChart trend={trend} metric={metric} pageViewsHref={pageViewsHref} eventsHref={eventsHref} />
      <section aria-label="Acquisition" class="grid gap-3">
        <p class={quiet}>
          Sources and channels are based on recorded arrivals, not unique visitors.
          {unavailable > 0 && ` ${number.format(unavailable)} ${unavailable === 1 ? 'page view' : 'page views'} without attribution excluded.`}
        </p>
        <div class="grid gap-4 md:grid-cols-2">
          <Ranking title="Top sources" label="Source" rows={sources} arrivals={arrivals} />
          <Channels rows={channels} arrivals={arrivals} />
        </div>
      </section>
      <div class="grid gap-4 md:grid-cols-2">
        <Ranking title="Top pages" label="Path" rows={pages} />
        <Ranking title="Custom events" label="Event" rows={events} />
      </div>
      <Campaigns rows={campaigns} />
    </div>
  )
}
