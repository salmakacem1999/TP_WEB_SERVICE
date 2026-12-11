import mongoose from 'mongoose'

// Trace d'un paiement simulé. Aucune donnée de carte n'est enregistrée
// (ni numéro, ni cryptogramme, ni titulaire, ni date d'expiration).
const paymentSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    buyerId: { type: mongoose.Schema.Types.ObjectId, required: true },
    status: { type: String, required: true, enum: ['succeeded', 'refused'] },
    amountInCents: { type: Number, required: true },
  },
  { versionKey: false, timestamps: { createdAt: true, updatedAt: false } },
)

export const Payment = mongoose.model('Payment', paymentSchema)

export function toPaymentView(payment) {
  return {
    bookingId: payment.bookingId.toString(),
    status: payment.status,
    amountInCents: payment.amountInCents,
    createdAt: payment.createdAt.toISOString(),
  }
}
