import mongoose from 'mongoose'

const ticketSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, required: true },
    buyerId: { type: mongoose.Schema.Types.ObjectId, required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Event' },
    // Dates copiées de l'événement (figées une fois publié) : tri et filtre par période sans jointure
    eventStartsAt: { type: Date, required: true },
    eventEndsAt: { type: Date, required: true },
    holder: {
      firstName: { type: String, required: true },
      lastName: { type: String, required: true },
    },
  },
  { versionKey: false, timestamps: { createdAt: true, updatedAt: false } },
)

ticketSchema.index({ buyerId: 1, eventStartsAt: 1 })

export const Ticket = mongoose.model('Ticket', ticketSchema)

export function toTicketView(ticket, event) {
  return {
    id: ticket._id.toString(),
    code: ticket.code,
    bookingId: ticket.bookingId.toString(),
    holder: { firstName: ticket.holder.firstName, lastName: ticket.holder.lastName },
    event: {
      id: event._id.toString(),
      title: event.title,
      venue: event.venue,
      address: {
        street: event.address.street,
        postalCode: event.address.postalCode,
        city: event.address.city,
      },
      startsAt: event.startsAt.toISOString(),
      endsAt: event.endsAt.toISOString(),
    },
  }
}
