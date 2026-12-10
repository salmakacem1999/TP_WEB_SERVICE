import mongoose from 'mongoose'
import { HttpError } from '../../errors.js'
import { paginate } from '../../pagination.js'
import { User } from '../auth/user.model.js'
import { Event, toPublicView, toOrganizerView } from './event.model.js'
import { LOCKED_WHEN_PUBLISHED } from './catalog.schemas.js'

const notFound = () => new HttpError(404, 'Événement introuvable')

// Filtre ville insensible à la casse (strength 2 : casse ignorée, accents pris en compte)
const CASE_INSENSITIVE = { locale: 'fr', strength: 2 }

function findOrNull(filter) {
  if (!mongoose.isValidObjectId(filter._id)) return null
  return Event.findOne(filter)
}

// GET /events : publiés et à venir, par date de début croissante
export async function listPublishedEvents(ctx) {
  const { page, limit, city, category } = ctx.state.query
  const filter = {
    status: 'published',
    startsAt: { $gt: new Date() },
    ...(city && { 'address.city': city }),
    ...(category && { category }),
  }
  ctx.body = await paginate(
    Event.find(filter).sort({ startsAt: 1, _id: 1 }).collation(CASE_INSENSITIVE),
    Event.countDocuments(filter).collation(CASE_INSENSITIVE),
    { page, limit },
    toPublicView,
  )
}

// GET /events/:id : un brouillon est introuvable
export async function getPublishedEvent(ctx) {
  const event = await findOrNull({ _id: ctx.params.id, status: 'published' })
  if (!event) throw notFound()
  ctx.body = toPublicView(event)
}

// POST /events : création d'un brouillon ; le serveur fixe statut et places disponibles
export async function createEvent(ctx) {
  const organizer = await User.findById(ctx.state.user.id)
  if (!organizer) throw new HttpError(401, 'Jeton absent, invalide ou expiré', { 'WWW-Authenticate': 'Bearer' })

  const event = await Event.create({
    ...ctx.request.body,
    organizerId: organizer._id,
    organizationName: organizer.organizationName,
    availableSeats: ctx.request.body.capacity,
    status: 'draft',
  })

  ctx.status = 201
  ctx.set('Location', `/api/v1/users/me/events/${event.id}`)
  ctx.body = toOrganizerView(event)
}

// GET /users/me/events : mes événements, brouillons compris
export async function listMyEvents(ctx) {
  const filter = { organizerId: ctx.state.user.id }
  ctx.body = await paginate(
    Event.find(filter).sort({ startsAt: 1, _id: 1 }),
    Event.countDocuments(filter),
    ctx.state.query,
    toOrganizerView,
  )
}

// GET /users/me/events/:id : l'événement d'un autre organisateur est introuvable
export async function getMyEvent(ctx) {
  const event = await findOrNull({ _id: ctx.params.id, organizerId: ctx.state.user.id })
  if (!event) throw notFound()
  ctx.body = toOrganizerView(event)
}

// PATCH /events/:id : modifier, ou publier avec { status: 'published' }
export async function updateEvent(ctx) {
  const ownerFilter = { _id: ctx.params.id, organizerId: ctx.state.user.id }
  const event = await findOrNull(ownerFilter)
  if (!event) throw notFound()

  const changes = ctx.request.body
  const updated = changes.status ? await publish(event, ownerFilter) : await modify(event, ownerFilter, changes)
  ctx.body = toOrganizerView(updated)
}

async function publish(event, ownerFilter) {
  if (event.status === 'published') throw new HttpError(409, "L'événement est déjà publié")
  if (event.startsAt <= new Date()) throw new HttpError(409, 'Un événement passé ne peut pas être publié')

  // Le filtre sur le statut évite une double publication concurrente
  const updated = await Event.findOneAndUpdate(
    { ...ownerFilter, status: 'draft' },
    { $set: { status: 'published' } },
    { returnDocument: 'after' },
  )
  if (!updated) throw new HttpError(409, "L'événement est déjà publié")
  return updated
}

async function modify(event, ownerFilter, changes) {
  if (event.status === 'published') {
    const locked = LOCKED_WHEN_PUBLISHED.filter((field) => field in changes)
    if (locked.length) {
      throw new HttpError(409, `Événement publié : ces champs ne se modifient plus (${locked.join(', ')})`)
    }
  } else {
    const startsAt = changes.startsAt ?? event.startsAt
    const endsAt = changes.endsAt ?? event.endsAt
    if (changes.startsAt && startsAt <= new Date()) throw new HttpError(400, 'La date de début doit être future')
    if (endsAt <= startsAt) throw new HttpError(400, 'La date de fin doit suivre la date de début')
  }

  // Mise à jour atomique : les places réservées (capacity - availableSeats) sont conservées.
  // $literal empêche qu'une valeur saisie commençant par « $ » soit lue comme un champ.
  const { capacity, ...fields } = changes
  const set = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, { $literal: value }]))
  const filter = { ...ownerFilter, status: event.status }

  if (capacity !== undefined) {
    const booked = { $subtract: ['$capacity', '$availableSeats'] }
    filter.$expr = { $gte: [capacity, booked] }
    set.capacity = { $literal: capacity }
    set.availableSeats = { $subtract: [capacity, booked] }
  }

  const updated = await Event.findOneAndUpdate(filter, [{ $set: set }], { returnDocument: 'after', updatePipeline: true })
  if (!updated) {
    throw new HttpError(409, 'La capacité ne peut pas être inférieure au nombre de places déjà réservées')
  }
  return updated
}
