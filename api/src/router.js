import Router from '@koa/router'
import { isDbConnected } from './db.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { catalogRoutes } from './modules/catalog/catalog.routes.js'
import { bookingRoutes } from './modules/booking/booking.routes.js'
import { paymentRoutes } from './modules/payment/payment.routes.js'

export const router = new Router({ prefix: '/api/v1' })

router.get('/health', (ctx) => {
  ctx.status = isDbConnected() ? 200 : 503
  ctx.body = { status: isDbConnected() ? 'ok' : 'unavailable' }
})

authRoutes(router)
catalogRoutes(router)
bookingRoutes(router)
paymentRoutes(router)