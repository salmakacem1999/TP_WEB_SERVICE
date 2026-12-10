import { HttpError } from './errors.js'

// source 'body' : le corps validé remplace ctx.request.body.
// source 'query' : ctx.query ne garde que des chaînes, la requête validée (et convertie) va dans ctx.state.query.
export function validate(schema, source = 'body') {
  return async (ctx, next) => {
    const input = source === 'query' ? ctx.query : (ctx.request.body ?? {})
    const { value, error } = schema.validate(input, { abortEarly: false })
    if (error) throw new HttpError(400, error.details.map((detail) => detail.message).join(' ; '))
    if (source === 'query') ctx.state.query = value
    else ctx.request.body = value
    await next()
  }
}
