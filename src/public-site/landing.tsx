import { DashboardImage, PublicLayout, repository } from './layout'

export function landingPage() {
  return (
    <PublicLayout title="Self-hosted website analytics">
      <h1 class="font-serif text-[clamp(2.3rem,7vw,3.25rem)] leading-tight tracking-tight text-balance">
        Analytics for my own sites.
      </h1>
      <p class="mt-5 text-lg leading-relaxed text-base-content/75 sm:text-xl">
        I built Hez Track to see which pages people visit, which events they trigger, and where visitors come from.
        Run it on your own server or in your Cloudflare account, without visitor cookies.
      </p>
      <div class="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3">
        <a class="link link-hover link-primary font-semibold" href="/docs/docker">Deploy with Docker →</a>
        <a class="link link-hover link-primary font-semibold" href="/docs/deployment">Deploy to Cloudflare →</a>
        <a class="link link-hover text-base-content/75" href={repository}>Read the source ↗</a>
      </div>
      <figure class="mt-10 sm:mt-12">
        <DashboardImage />
        <figcaption class="mt-3 text-sm text-base-content/70">
          The sample dashboard shows a page view trend and an arrival from a tagged email campaign.
        </figcaption>
      </figure>
    </PublicLayout>
  )
}
