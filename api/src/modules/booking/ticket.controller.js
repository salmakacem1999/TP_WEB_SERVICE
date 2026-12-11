import mongoose from 'mongoose'
import { HttpError } from '../../errors.js'
import { paginate } from '../../pagination.js'
import { Ticket, toTicketView } from './ticket.model.js'

const toView = (ticket) => toTicketView(ticket, ticket.eventId)

// GET /users/me/tickets : par date de début croissante.
// upcoming : événement pas encore terminé ; past : événement terminé.
export async function listTickets(ctx) {
  const { page, limit, period } = ctx.state.query
  const now = new Date()
  const filter = {
    buyerId: ctx.state.user.id,
    ...(period === 'upcoming' && { eventEndsAt: { $gt: now } }),
    ...(period === 'past' && { eventEndsAt: { $lte: now } }),
  }
  ctx.body = await paginate(
    Ticket.find(filter).sort({ eventStartsAt: 1, _id: 1 }).populate('eventId'),
    Ticket.countDocuments(filter),
    { page, limit },
    toView,
  )
}

// GET /users/me/tickets/:id : le billet d'un autre est introuvable
export async function getTicket(ctx) {
  const ticket = mongoose.isValidObjectId(ctx.params.id)
    ? await Ticket.findOne({ _id: ctx.params.id, buyerId: ctx.state.user.id }).populate('eventId')
    : null
  if (!ticket) throw new HttpError(404, 'Billet introuvable')
  ctx.body = toView(ticket)
}
