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

export function setRefreshCookie(ctx, token) {
  ctx.cookies.secure = true
  ctx.cookies.set('refreshToken', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/api/v1/access-tokens',
    maxAge: REFRESH_TTL_SECONDS * 1000,
  })
}