import Joi from 'joi'
import { paginationFields } from '../../pagination.js'
import { CATEGORIES } from './event.model.js'

const address = Joi.object({
  street: Joi.string().trim().min(1).max(200).required(),
  postalCode: Joi.string().pattern(/^\d{5}$/).required(),
  city: Joi.string().trim().min(1).max(100).required(),
})

const fields = {
  title: Joi.string().trim().min(3).max(120),
  description: Joi.string().trim().min(1).max(2000),
  category: Joi.string().valid(...CATEGORIES),
  venue: Joi.string().trim().min(1).max(120),
  address,
  startsAt: Joi.date().iso(),
  endsAt: Joi.date().iso(),
  priceInCents: Joi.number().integer().min(100).max(100000),
  capacity: Joi.number().integer().min(1).max(10000),
}

// Champs figés une fois l'événement publié
export const LOCKED_WHEN_PUBLISHED = ['venue', 'address', 'startsAt', 'endsAt']

export const createEventSchema = Joi.object({
  ...fields,
  startsAt: fields.startsAt.greater('now'),
  endsAt: fields.endsAt.greater(Joi.ref('startsAt')),
}).options({ presence: 'required' })

// Les champs modifiés, ou { status: 'published' } seul
export const updateEventSchema = Joi.object({
  ...fields,
  status: Joi.string().valid('published'),
})
  .min(1)
  .without('status', Object.keys(fields))

export const listEventsQuerySchema = Joi.object({
  ...paginationFields,
  city: Joi.string().trim().max(100).allow(''),
  category: Joi.string().valid(...CATEGORIES),
})

export const myEventsQuerySchema = Joi.object(paginationFields)
