import { validate } from '../../validate.js'
import { registerSchema, loginSchema } from './auth.schemas.js'
import { register, login } from './auth.controller.js'

export function authRoutes(router) {
  router.post('/users', validate(registerSchema), register)
  router.post('/tokens', validate(loginSchema), login)
}