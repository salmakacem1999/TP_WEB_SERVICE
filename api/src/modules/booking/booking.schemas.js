import Joi from 'joi'
import { paginationFields } from '../../pagination.js'
import { BOOKING_STATUSES } from './booking.model.js'

export const createBookingSchema = Joi.object({
  quantity: Joi.number().strict().integer().min(1).max(10).required(),
})

export const listBookingsQuery = Joi.object({
  ...paginationFields,
  status: Joi.string().valid(...BOOKING_STATUSES),
  eventId: Joi.string().hex().length(24),
})

export const listTicketsQuery = Joi.object({
  ...paginationFields,
  period: Joi.string().valid('upcoming', 'past'),
})