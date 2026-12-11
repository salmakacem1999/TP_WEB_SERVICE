import { validate } from '../../validate.js'
import { authenticate } from '../auth/authenticate.js'
import { paymentSchema } from './payment.schemas.js'
import { payBooking } from './payment.controller.js'

export function paymentRoutes(router) {
  router.post('/bookings/:id/payments', authenticate, validate(paymentSchema), payBooking)
}
