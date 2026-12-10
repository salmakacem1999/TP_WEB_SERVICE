import { validate, validateQuery } from '../../validate.js'
import { authenticate, requireRole } from '../auth/authenticate.js'
import {
  createEventSchema,
  updateEventSchema,
  listEventsQuerySchema,
  myEventsQuerySchema,
} from './catalog.schemas.js'
import {
  listPublishedEvents,
  getPublishedEvent,
  createEvent,
  updateEvent,
  listMyEvents,
  getMyEvent,
} from './catalog.controller.js'

const organizerOnly = [authenticate, requireRole('organizer')]

export function catalogRoutes(router) {
  router.get('/events', validateQuery(listEventsQuerySchema), listPublishedEvents)
  router.get('/events/:id', getPublishedEvent)
  router.post('/events', ...organizerOnly, validate(createEventSchema), createEvent)
  router.patch('/events/:id', ...organizerOnly, validate(updateEventSchema), updateEvent)

  router.get('/users/me/events', ...organizerOnly, validateQuery(myEventsQuerySchema), listMyEvents)
  router.get('/users/me/events/:id', ...organizerOnly, getMyEvent)
}
