import { HttpError } from '../../errors.js'
import { User } from '../auth/user.model.js'
import { findBuyerBooking, isPayable, markBookingPaid, issueTickets } from '../booking/booking.service.js'
import { Payment, toPaymentView } from './payment.model.js'
import { ACCEPTED_CARD } from './payment.schemas.js'

const notPayable = () => new HttpError(409, "Cette réservation n'est plus en attente de paiement")

// POST /bookings/:id/payments : paiement simulé.
// Carte acceptée : réservation payée et billets émis. Carte refusée : la réservation
// reste en attente (nouvel essai possible avant expiration). Dans les deux cas : 201.
export async function payBooking(ctx) {
  const { billingAddress, card } = ctx.request.body
  const buyerId = ctx.state.user.id

  const booking = await findBuyerBooking(ctx.params.id, buyerId)
  if (!booking) throw new HttpError(404, 'Réservation introuvable')
  if (!isPayable(booking)) throw notPayable()

  const record = (status) =>
    Payment.create({ bookingId: booking._id, buyerId, status, amountInCents: booking.totalInCents })

  if (card.number !== ACCEPTED_CARD) {
    ctx.status = 201
    ctx.body = toPaymentView(await record('refused'))
    return
  }

  const paid = await markBookingPaid(booking, billingAddress)
  if (!paid) throw notPayable()

  const buyer = await User.findById(buyerId)
  await issueTickets(paid, { firstName: buyer.firstName, lastName: buyer.lastName })

  ctx.status = 201
  ctx.body = toPaymentView(await record('succeeded'))
}
