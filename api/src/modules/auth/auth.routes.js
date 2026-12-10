import { validate } from '../../validate.js'
import { registerSchema, loginSchema } from './auth.schemas.js'
import { register, login, refreshAccessToken, logout } from './auth.controller.js'

export function authRoutes(router) {
  router.post('/users', validate(registerSchema), register)
  router.post('/tokens', validate(loginSchema), login)
  router.delete('/tokens', logout)
  router.post('/access-tokens', refreshAccessToken)
}
