import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { Event } from '../catalog/event.model.js'
import { Booking } from './booking.model.js'
import { Ticket } from './ticket.model.js'

// Fonctions offertes aux autres modules (paiement) : seul le module booking écrit
// dans les réservations et les billets.

export function findBuyerBooking(bookingId, buyerId) {
  if (!mongoose.isValidObjectId(bookingId)) return null
  return Booking.findOne({ _id: bookingId, buyerId })
}

export const isPayable = (booking, now = new Date()) =>
  booking.status === 'pending' && booking.expiresAt > now

// Passe la réservation à « payée » si elle est encore en attente et non expirée.
// Renvoie null si elle a changé d'état entre-temps (expiration, abandon, double paiement).
export function markBookingPaid(booking, billingAddress) {
  return Booking.findOneAndUpdate(
    { _id: booking._id, buyerId: booking.buyerId, status: 'pending', expiresAt: { $gt: new Date() } },
    { $set: { status: 'paid', billingAddress } },
    { returnDocument: 'after' },
  )
}

// Un billet par place, chacun avec un code unique et imprévisible
export async function issueTickets(booking, holder) {
  const event = await Event.findById(booking.eventId)
  const tickets = Array.from({ length: booking.quantity }, () => ({
    code: randomBytes(16).toString('hex'),
    bookingId: booking._id,
    buyerId: booking.buyerId,
    eventId: booking.eventId,
    eventStartsAt: event.startsAt,
    eventEndsAt: event.endsAt,
    holder,
  }))
  return Ticket.insertMany(tickets)
}
