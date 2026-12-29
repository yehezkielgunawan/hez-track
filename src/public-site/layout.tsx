import type { PropsWithChildren } from 'hono/jsx'
import { Layout } from '../views'

export const repository = 'https://github.com/yehezkielgunawan/hez-track'

export function PublicLayout({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <Layout title={title}>
      <div class="mx-auto max-w-[45rem] px-5 font-sans">
        <header class="flex flex-wrap items-center justify-between gap-4 border-b border-base-300 py-6 sm:py-8">
          <a href="/" class="flex items-center gap-2.5 text-lg font-semibold tracking-tight sm:text-xl">
            <img src="/logo.svg" width={32} height={32} alt="" /> Hez Track
          </a>
          <nav aria-label="Main" class="flex gap-4 text-sm font-medium sm:gap-7 sm:text-base">
            <a class="link link-hover" href="/docs">Docs</a>
            <a class="link link-hover" href={repository}>GitHub ↗</a>
          </nav>
        </header>
        <main class="py-10 sm:py-16">{children}</main>
        <footer class="flex flex-wrap gap-x-5 gap-y-3 border-t border-base-300 py-7 text-sm text-primary">
          <a class="link link-hover" href="/docs/quick-start">Quick start</a>
          <a class="link link-hover" href="/docs/events">Custom events</a>
          <a class="link link-hover" href="/docs/troubleshooting">Troubleshooting</a>
          <a class="link link-hover" href="/docs/privacy">Privacy</a>
          <a class="link link-hover sm:ml-auto" href="/dashboard">Dashboard</a>
        </footer>
      </div>
    </Layout>
  )
}

export function DashboardImage() {
  return (
    <img class="w-full rounded-xl border border-base-300" src="/docs/screenshots/first-page-view.png"
      width={1040} height={1536} alt="Example Shop dashboard showing a traffic chart, one page view for /pricing, and one email arrival." />
  )
}
