import jwt from 'jsonwebtoken'
import { config } from '../../config.js'

const ACCESS_TTL_SECONDS = 15 * 60
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60

export function signAccessToken(user) {
  return jwt.sign({ type: 'access', role: user.role }, config.jwtAccessSecret, {
    subject: user.id,
    expiresIn: ACCESS_TTL_SECONDS,
  })
}

export function signRefreshToken(user) {
  return jwt.sign({ type: 'refresh' }, config.jwtRefreshSecret, {
    subject: user.id,
    expiresIn: REFRESH_TTL_SECONDS,
  })
}

export const REFRESH_COOKIE_NAME = 'refreshToken'

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  path: '/api/v1/access-tokens',
}

export function setRefreshCookie(ctx, token) {
  // Koa refuse un cookie Secure sur une connexion HTTP : on l'autorise (localhost en dev)
  ctx.cookies.secure = true
  ctx.cookies.set(REFRESH_COOKIE_NAME, token, {
    ...REFRESH_COOKIE_OPTIONS,
    maxAge: REFRESH_TTL_SECONDS * 1000,
  })
}

export function clearRefreshCookie(ctx) {
  ctx.cookies.secure = true
  // Valeur nulle : Set-Cookie vide avec une date d'expiration passée, sur le même chemin
  ctx.cookies.set(REFRESH_COOKIE_NAME, null, REFRESH_COOKIE_OPTIONS)
}

// Vérifie la signature, l'algorithme, l'expiration et le type du jeton de rafraîchissement.
// Renvoie le payload, ou null si le jeton est absent ou invalide.
export function verifyRefreshToken(token) {
  if (!token) return null
  try {
    const payload = jwt.verify(token, config.jwtRefreshSecret, { algorithms: ['HS256'] })
    return payload.type === 'refresh' && payload.sub ? payload : null
  } catch {
    return null
  }
}