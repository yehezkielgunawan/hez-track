import { Hono } from 'hono'
import app from './app'

const worker = new Hono<{ Bindings: Env }>()
worker.route('/', app)

export default worker
