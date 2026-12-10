import mongoose from 'mongoose'

export const BOOKING_STATUSES = ['pending', 'paid', 'released', 'expired']

const billingAddressSchema = new mongoose.Schema(
  {
    street: { type: String, required: true, trim: true, maxlength: 200 },
    postalCode: { type: String, required: true, match: /^\d{5}$/ },
    city: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { _id: false },
)

const bookingSchema = new mongoose.Schema(
  {
    buyerId: { type: mongoose.Schema.Types.ObjectId, required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Event' },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    unitPriceInCents: { type: Number, required: true },
    totalInCents: { type: Number, required: true },
    status: { type: String, required: true, enum: BOOKING_STATUSES, default: 'pending' },
    billingAddress: { type: billingAddressSchema, default: null },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false, timestamps: { createdAt: true, updatedAt: false } },
)

bookingSchema.index(
  { buyerId: 1, eventId: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } },
)
bookingSchema.index({ buyerId: 1, createdAt: -1 })
bookingSchema.index({ status: 1, expiresAt: 1 })

export const Booking = mongoose.model('Booking', bookingSchema)

export function toBookingView(booking, event) {
  return {
    id: booking._id.toString(),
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
    quantity: booking.quantity,
    unitPriceInCents: booking.unitPriceInCents,
    totalInCents: booking.totalInCents,
    status: booking.status,
    billingAddress: booking.billingAddress
      ? {
          street: booking.billingAddress.street,
          postalCode: booking.billingAddress.postalCode,
          city: booking.billingAddress.city,
        }
      : null,
    createdAt: booking.createdAt.toISOString(),
    expiresAt: booking.expiresAt.toISOString(),
  }
}