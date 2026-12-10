import { HttpError } from '../../errors.js'
import { config } from '../../config.js'
import { Event } from '../catalog/event.model.js'
import { Booking, toBookingView } from './booking.model.js'

const OBJECT_ID = /^[0-9a-f]{24}$/i
const notFound = () => new HttpError(404, 'Ressource introuvable')

const giveBackSeats = (eventId, quantity) =>
  Event.updateOne({ _id: eventId }, { $inc: { availableSeats: quantity } })

export async function createBooking(ctx) {
  const eventId = ctx.params.id
  if (!OBJECT_ID.test(eventId)) throw notFound()
  const { quantity } = ctx.request.body
  const buyerId = ctx.state.user.id
  const now = new Date()

  if (await Booking.exists({ buyerId, eventId, status: 'pending' })) {
    throw new HttpError(409, 'Vous avez déjà une réservation en attente pour cet événement')
  }

  const event = await Event.findOneAndUpdate(
    { _id: eventId, status: 'published', endsAt: { $gt: now }, availableSeats: { $gte: quantity } },
    { $inc: { availableSeats: -quantity } },
    { returnDocument: 'after' },
  )

  if (!event) {
    const existing = await Event.findById(eventId)
    if (!existing || existing.status !== 'published') throw notFound()
    if (existing.endsAt <= now) throw new HttpError(409, 'Cet événement est terminé')
    throw new HttpError(409, 'Il ne reste pas assez de places')
  }

  let booking
  try {
    booking = await Booking.create({
      buyerId,
      eventId,
      quantity,
      unitPriceInCents: event.priceInCents,
      totalInCents: event.priceInCents * quantity,
      expiresAt: new Date(now.getTime() + config.bookingTtlSeconds * 1000),
    })
  } catch (error) {
    await giveBackSeats(eventId, quantity)
    if (error.code === 11000) {
      throw new HttpError(409, 'Vous avez déjà une réservation en attente pour cet événement')
    }
    throw error
  }

  ctx.status = 201
  ctx.set('Location', `/api/v1/bookings/${booking.id}`)
  ctx.body = toBookingView(booking, event)
}

export async function listBookings(ctx) {
  const { page, limit, status, eventId } = ctx.state.query
  const filter = { buyerId: ctx.state.user.id, ...(status && { status }), ...(eventId && { eventId }) }

  const [total, bookings] = await Promise.all([
    Booking.countDocuments(filter),
    Booking.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip({ page, limit }))
      .limit(limit)
      .populate('eventId'),
  ])

  ctx.body = {
    data: bookings.map((booking) => toBookingView(booking, booking.eventId)),
    meta: buildMeta({ page, limit }, total),
  }
}

export async function getBooking(ctx) {
  if (!OBJECT_ID.test(ctx.params.id)) throw notFound()
  const booking = await Booking.findOne({ _id: ctx.params.id, buyerId: ctx.state.user.id }).populate('eventId')
  if (!booking) throw notFound()
  ctx.body = toBookingView(booking, booking.eventId)
}

export async function abandonBooking(ctx) {
  if (!OBJECT_ID.test(ctx.params.id)) throw notFound()
  const filter = { _id: ctx.params.id, buyerId: ctx.state.user.id }

  const booking = await Booking.findOneAndUpdate(
    { ...filter, status: 'pending', expiresAt: { $gt: new Date() } },
    { status: 'released' },
  )
  if (!booking) {
    throw (await Booking.exists(filter))
      ? new HttpError(409, "Cette réservation n'est plus en attente")
      : notFound()
  }

  await giveBackSeats(booking.eventId, booking.quantity)
  ctx.status = 204
}