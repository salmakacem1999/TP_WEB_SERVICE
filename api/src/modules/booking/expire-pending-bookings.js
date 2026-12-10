import { Event } from '../catalog/event.model.js'
import { Booking } from './booking.model.js'

export async function expirePendingBookings() {
  for (;;) {
    const booking = await Booking.findOneAndUpdate(
      { status: 'pending', expiresAt: { $lte: new Date() } },
      { status: 'expired' },
    )
    if (!booking) return
    await Event.updateOne({ _id: booking.eventId }, { $inc: { availableSeats: booking.quantity } })
  }
}