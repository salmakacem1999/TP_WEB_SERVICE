import { HttpError } from '../../errors.js'

const WINDOW_MS = 60_000
const MAX_ATTEMPTS = 5

const attempts = new Map()

function recentAttempts(key, now) {
  const list = (attempts.get(key) ?? []).filter((time) => now - time < WINDOW_MS)
  if (list.length) attempts.set(key, list)
  else attempts.delete(key)
  return list
}

export function registerLoginAttempt(key) {
  const now = Date.now()
  const list = recentAttempts(key, now)
  if (list.length >= MAX_ATTEMPTS) {
    const retryAfter = Math.ceil((list[0] + WINDOW_MS - now) / 1000)
    throw new HttpError(429, 'Trop de tentatives de connexion, réessayez plus tard', {
      'Retry-After': String(retryAfter),
    })
  }
  list.push(now)
  attempts.set(key, list)
}

export function clearLoginAttempts(key) {
  attempts.delete(key)
}

setInterval(() => {
  const now = Date.now()
  for (const key of attempts.keys()) recentAttempts(key, now)
}, WINDOW_MS).unref()