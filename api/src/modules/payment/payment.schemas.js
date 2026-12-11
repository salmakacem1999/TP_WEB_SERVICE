import Joi from 'joi'

// Seules les cartes de test sont acceptées
export const ACCEPTED_CARD = '4242424242424242'
export const REFUSED_CARD = '4000000000000002'

function notExpired(card, helpers) {
  const now = new Date()
  const current = now.getFullYear() * 12 + now.getMonth() + 1
  if (card.expiryYear * 12 + card.expiryMonth < current) return helpers.message('La carte est expirée')
  return card
}

export const paymentSchema = Joi.object({
  billingAddress: Joi.object({
    street: Joi.string().trim().min(1).max(200).required(),
    postalCode: Joi.string().pattern(/^\d{5}$/).required(),
    city: Joi.string().trim().min(1).max(100).required(),
  }).required(),
  card: Joi.object({
    holderName: Joi.string().trim().min(1).max(100).required(),
    number: Joi.string().valid(ACCEPTED_CARD, REFUSED_CARD).required(),
    expiryMonth: Joi.number().integer().min(1).max(12).required(),
    expiryYear: Joi.number().integer().min(2000).max(2100).required(),
    cvc: Joi.string().pattern(/^\d{3}$/).required(),
  })
    .custom(notExpired)
    .required(),
})
