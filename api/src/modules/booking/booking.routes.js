import { validate, validateQuery } from '../../validate.js'
import { authenticate } from '../auth/authenticate.js'
import { createBookingSchema, listBookingsQuery, listTicketsQuery } from './booking.schemas.js'
import { createBooking, listBookings, getBooking, abandonBooking } from './booking.controller.js'
import { listTickets, getTicket } from './ticket.controller.js'

export function bookingRoutes(router) {
  router.post('/events/:id/bookings', authenticate, validate(createBookingSchema), createBooking)
  router.get('/users/me/bookings', authenticate, validateQuery(listBookingsQuery), listBookings)
  router.get('/bookings/:id', authenticate, getBooking)
  router.delete('/bookings/:id', authenticate, abandonBooking)

  router.get('/users/me/tickets', authenticate, validateQuery(listTicketsQuery), listTickets)
  router.get('/users/me/tickets/:id', authenticate, getTicket)
}
