import { HttpError } from './errors.js'

function check(schema, data) {
  const { value, error } = schema.validate(data, { abortEarly: false })
  if (error) throw new HttpError(400, error.details.map((detail) => detail.message).join(' ; '))
  return value
}

export function validate(schema) {
  return async (ctx, next) => {
    ctx.request.body = check(schema, ctx.request.body ?? {})
    await next()
  }
}

export function validateQuery(schema) {
  return async (ctx, next) => {
    ctx.state.query = check(schema, ctx.query)
    await next()
  }
}