import { HttpError } from './errors.js'

export function validate(schema) {
  return async (ctx, next) => {
    const { value, error } = schema.validate(ctx.request.body ?? {}, { abortEarly: false })
    if (error) throw new HttpError(400, error.details.map((detail) => detail.message).join(' ; '))
    ctx.request.body = value
    await next()
  }
}