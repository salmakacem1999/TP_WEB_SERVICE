import Joi from 'joi'

export const registerSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(50).required(),
  lastName: Joi.string().trim().min(1).max(50).required(),
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
  password: Joi.string().min(12).max(128).required(),
  role: Joi.string().valid('user', 'organizer').required(),
  organizationName: Joi.when('role', {
    is: 'organizer',
    then: Joi.string().trim().min(2).max(100).required(),
    otherwise: Joi.forbidden(),
  }),
})

export const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
  password: Joi.string().max(128).required(),
})