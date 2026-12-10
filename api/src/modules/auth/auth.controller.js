import argon2 from 'argon2'
import mongoose from 'mongoose'
import { HttpError } from '../../errors.js'
import { User } from './user.model.js'
import {
  signAccessToken,
  signRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  verifyRefreshToken,
  REFRESH_COOKIE_NAME,
} from './tokens.js'
import { registerLoginAttempt, clearLoginAttempts } from './login-rate-limit.js'

const DUMMY_HASH = await argon2.hash('mot-de-passe-factice')

export async function register(ctx) {
  const { password, ...fields } = ctx.request.body
  const passwordHash = await argon2.hash(password)

  let user
  try {
    user = await User.create({ ...fields, passwordHash })
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'Cette adresse e-mail est déjà utilisée')
    throw error
  }

  ctx.status = 201
  ctx.set('Location', '/api/v1/users/me')
  ctx.body = user.toJSON()
}

export async function login(ctx) {
  const { email, password } = ctx.request.body

  const attemptKey = `${ctx.ip}|${email}`
  registerLoginAttempt(attemptKey)

  const user = await User.findOne({ email }).select('+passwordHash')
  const passwordIsValid = await argon2.verify(user?.passwordHash ?? DUMMY_HASH, password)

  if (!user || !passwordIsValid) {
    throw new HttpError(401, 'Identifiants incorrects', { 'WWW-Authenticate': 'Bearer' })
  }

  clearLoginAttempts(attemptKey)
  setRefreshCookie(ctx, signRefreshToken(user))
  ctx.status = 201
  ctx.body = { accessToken: signAccessToken(user) }
}

export async function refreshAccessToken(ctx) {
  const payload = verifyRefreshToken(ctx.cookies.get(REFRESH_COOKIE_NAME))
  // isValid évite une CastError (500) si le sub n'est pas un ObjectId
  const user = payload && mongoose.isValidObjectId(payload.sub) ? await User.findById(payload.sub) : null

  if (!user) {
    throw new HttpError(401, 'Jeton de rafraîchissement absent, invalide ou expiré', {
      'WWW-Authenticate': 'Bearer',
    })
  }

  ctx.status = 201
  ctx.body = { accessToken: signAccessToken(user) }
}

export async function me(ctx) {
  const user = await User.findById(ctx.state.user.id)
  if (!user) {
    throw new HttpError(401, 'Jeton absent, invalide ou expiré', { 'WWW-Authenticate': 'Bearer' })
  }
  ctx.body = user.toJSON()
}

export async function logout(ctx) {
  clearRefreshCookie(ctx)
  ctx.status = 204
}