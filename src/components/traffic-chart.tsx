import type { Trend, TrendPoint } from '../analytics'

export type Metric = 'pageViews' | 'events'
const number = new Intl.NumberFormat('en-US')
const shortDate = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
const shortTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
const shortMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', year: 'numeric' })
const units = { hour: 'Hourly', day: 'Daily', week: 'Weekly', month: 'Monthly groups' }
const timestamp = (value: number) => new Date(value).toISOString().replace('T', ' ').replace(/:\d{2}\.\d{3}Z$/, '')
const interval = (point: TrendPoint) => `${timestamp(point.start)} – ${timestamp(point.end)}`

export function TrafficChart({ trend, metric, pageViewsHref, eventsHref }: {
  trend: Trend
  metric: Metric
  pageViewsHref: string
  eventsHref: string
}) {
  const { points, unit } = trend
  const label = metric === 'events' ? 'Events' : 'Page views'
  const peak = Math.max(0, ...points.map((point) => point[metric]))
  const ceiling = Math.max(2, Math.ceil(peak / 2) * 2)
  const width = 800
  const height = 160
  const step = width / points.length
  const coordinates = points.map((point, i) => `${(i + 0.5) * step},${height * (1 - point[metric] / ceiling)}`)
  const axisFormat = unit === 'hour' ? shortTime : unit === 'month' ? shortMonth : shortDate
  const ticks = points.filter((_, i) => i === 0 || i === Math.floor(points.length / 2) || i === points.length - 1)

  return (
    <section class="card card-border min-w-0 bg-base-200 p-4 sm:p-6">
      <header class="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="card-title">Traffic overview</h2>
          <p class="mt-1 text-xs text-base-content/70">{units[unit]} · UTC</p>
        </div>
        <nav class="flex flex-wrap gap-1" aria-label="Chart metric">
          <a class={`btn btn-sm ${metric === 'pageViews' ? 'btn-primary' : 'btn-ghost'}`} href={pageViewsHref}
            aria-current={metric === 'pageViews' ? 'true' : undefined}>Page views</a>
          <a class={`btn btn-sm ${metric === 'events' ? 'btn-primary' : 'btn-ghost'}`} href={eventsHref}
            aria-current={metric === 'events' ? 'true' : undefined}>Events</a>
        </nav>
      </header>
      {peak === 0 ? <p class="rounded-box border border-dashed border-base-300 px-4 py-10 text-center text-sm text-base-content/70">
        No {label.toLowerCase()} recorded in this date range.
      </p> : (
        <figure>
          <div class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
            <div aria-hidden="true" class="flex flex-col justify-between text-right font-mono text-xs text-base-content/70">
              <span>{number.format(ceiling)}</span><span>{number.format(ceiling / 2)}</span><span>0</span>
            </div>
            <svg viewBox={`0 -4 ${width} ${height + 8}`} preserveAspectRatio="none" role="img"
              aria-label={`${label} over time`} class="h-40 w-full overflow-visible sm:h-56">
              <desc>Counts by UTC interval. Exact values are available below.</desc>
              {[0, height / 2, height].map((y) =>
                <line x1="0" x2={width} y1={y} y2={y} class="stroke-base-300" vector-effect="non-scaling-stroke" />)}
              <polygon points={`0,${height} ${coordinates.join(' ')} ${width},${height}`} class="fill-primary/15" />
              <polyline points={coordinates.join(' ')} fill="none" stroke-width="2"
                stroke-linejoin="round" stroke-linecap="round" class="stroke-primary" vector-effect="non-scaling-stroke" />
              {points.length === 1 && <line x1={width / 2 - 4} x2={width / 2 + 4} y1={height * (1 - peak / ceiling)}
                y2={height * (1 - peak / ceiling)} stroke-width="4" stroke-linecap="round" class="stroke-primary"
                vector-effect="non-scaling-stroke" />}
              {points.map((point, i) => (
                <rect x={i * step} y={0} width={step} height={height} class="fill-transparent hover:fill-primary/10">
                  <title>{`${interval(point)} UTC: ${number.format(point[metric])} ${label.toLowerCase()}`}</title>
                </rect>
              ))}
            </svg>
            <figcaption aria-hidden="true" class="col-start-2 mt-2 flex justify-between gap-2 font-mono text-xs text-base-content/70">
              {ticks.map((point, i) => (
                <span class={ticks.length === 3 && i === 1 ? 'hidden sm:inline' : ''}>{axisFormat.format(point.start)}</span>
              ))}
            </figcaption>
          </div>
        </figure>
      )}
      <details class="mt-4 border-t border-base-300 pt-3">
        <summary class="cursor-pointer text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary">Show exact values</summary>
        <div class="mt-2 max-h-64 overflow-auto" tabindex={0} role="region" aria-label="Traffic counts by interval">
          <table class="table table-sm table-pin-rows">
            <thead><tr><th scope="col">Interval (UTC)</th><th class="text-right" scope="col">{label}</th></tr></thead>
            <tbody>{points.map((point) => <tr>
              <th scope="row" class="whitespace-normal font-normal">{interval(point)}</th>
              <td class="text-right tabular-nums">{number.format(point[metric])}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
