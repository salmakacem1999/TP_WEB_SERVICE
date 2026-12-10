import mongoose from 'mongoose'

export const CATEGORIES = ['concert', 'party', 'festival', 'show', 'conference']

const addressSchema = new mongoose.Schema(
  {
    street: { type: String, required: true, trim: true, maxlength: 200 },
    postalCode: { type: String, required: true, match: /^\d{5}$/ },
    city: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { _id: false },
)

const eventSchema = new mongoose.Schema(
  {
    // Référence par identifiant seulement : le module reste séparable du module auth
    organizerId: { type: mongoose.Schema.Types.ObjectId, required: true },
    organizationName: { type: String, required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, required: true, enum: CATEGORIES },
    venue: { type: String, required: true, trim: true, maxlength: 120 },
    address: { type: addressSchema, required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    priceInCents: { type: Number, required: true, min: 100, max: 100000 },
    capacity: { type: Number, required: true, min: 1, max: 10000 },
    availableSeats: { type: Number, required: true, min: 0 },
    status: { type: String, required: true, enum: ['draft', 'published'], default: 'draft' },
    imageUrl: { type: String, default: null },
  },
  { versionKey: false, timestamps: true },
)

eventSchema.index({ status: 1, startsAt: 1 })
eventSchema.index({ organizerId: 1, startsAt: 1 })

export const Event = mongoose.model('Event', eventSchema)

// Vue publique : ni statut, ni capacité, ni organisateur
export function toPublicView(event) {
  return {
    id: event._id.toString(),
    title: event.title,
    organizationName: event.organizationName,
    description: event.description,
    category: event.category,
    venue: event.venue,
    address: {
      street: event.address.street,
      postalCode: event.address.postalCode,
      city: event.address.city,
    },
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    priceInCents: event.priceInCents,
    availableSeats: event.availableSeats,
    imageUrl: event.imageUrl ?? null,
  }
}

export function toOrganizerView(event) {
  return { ...toPublicView(event), status: event.status, capacity: event.capacity }
}
