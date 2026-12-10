import { STATUS_CODES } from 'node:http'
import { HttpError } from './errors.js'

function sendProblem(ctx, status, detail) {
  ctx.status = status
  ctx.body = {
    type: 'about:blank',
    title: STATUS_CODES[status],
    status,
    ...(detail && { detail }),
  }
  ctx.type = 'application/problem+json'
}

export async function errorHandler(ctx, next) {
  try {
    await next()
    if (ctx.status >= 400 && ctx.body == null) sendProblem(ctx, ctx.status)
  } catch (err) {
    const status = err.status >= 400 && err.status < 500 ? err.status : 500
    if (status === 500) {
      console.error(err)
      return sendProblem(ctx, 500)
    }
    if (err.headers) ctx.set(err.headers)
    sendProblem(ctx, status, err instanceof HttpError ? err.message : undefined)
  }
}