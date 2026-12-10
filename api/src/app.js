import Koa from 'koa'
import cors from '@koa/cors'
import { bodyParser } from '@koa/bodyparser'
import respond from 'koa-respond'
import { config } from './config.js'
import { router } from './router.js'
import { errorHandler } from './error-handler.js'
import { securityHeaders } from './security-headers.js'

export const app = new Koa()

app.use(errorHandler)
app.use(securityHeaders)
app.use(
  cors({
    origin: (ctx) => (ctx.get('Origin') === config.clientOrigin ? config.clientOrigin : ''),
    credentials: true,
  }),
)
app.use(bodyParser({ jsonLimit: '10kb' }))
app.use(respond())
app.use(router.routes())
app.use(router.allowedMethods())