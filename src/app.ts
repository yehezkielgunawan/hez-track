import { Hono } from 'hono'
import auth from './auth'
import collect from './collect'
import dashboard from './dashboard'
import logo from './logo.svg?raw'
import publicSite from './public-site'
import sites from './sites'
import stylesheet from './style.css?inline'
import tracker from './tracker.js?raw'
import type { AppEnv } from './environment'

const app = new Hono<AppEnv>()

app.use(async (c, next) => {
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'same-origin')
  c.header('Content-Security-Policy', "default-src 'none'; style-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
  await next()
})

app.route('/', publicSite)
app.get('/logo.svg', (c) => c.body(logo, 200, {
  'Content-Type': 'image/svg+xml; charset=utf-8',
  'Cache-Control': 'public, max-age=300',
}))
app.get('/style.css', (c) => c.body(stylesheet, 200, {
  'Content-Type': 'text/css; charset=utf-8',
  'Cache-Control': 'public, max-age=300',
}))
app.get('/tracker.js', (c) => c.body(tracker, 200, {
  'Content-Type': 'text/javascript; charset=utf-8',
  'Cache-Control': 'public, max-age=300',
}))
app.route('/', auth)
app.route('/', sites)
app.route('/', collect)
app.route('/', dashboard)

export default app
