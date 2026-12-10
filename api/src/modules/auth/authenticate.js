import jwt from 'jsonwebtoken'
import { config } from '../../config.js'
import { HttpError } from '../../errors.js'

const unauthorized = () =>
  new HttpError(401, 'Jeton absent, invalide ou expiré', { 'WWW-Authenticate': 'Bearer' })

export async function authenticate(ctx, next) {
  const [scheme, token] = (ctx.get('Authorization') || '').split(' ')
  if (scheme !== 'Bearer' || !token) throw unauthorized()

  let payload
  try {
    payload = jwt.verify(token, config.jwtAccessSecret, { algorithms: ['HS256'] })
  } catch {
    throw unauthorized()
  }
  if (payload.type !== 'access') throw unauthorized()

  ctx.state.user = { id: payload.sub, role: payload.role }
  await next()
}

export function requireRole(role) {
  return async (ctx, next) => {
    if (ctx.state.user.role !== role) throw new HttpError(403, 'Rôle insuffisant')
    await next()
  }
}