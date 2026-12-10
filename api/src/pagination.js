import Joi from 'joi'
import { HttpError } from './errors.js'

export const MAX_LIMIT = 20

// À inclure dans le schéma Joi de la requête de chaque liste
export const paginationFields = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(MAX_LIMIT).default(MAX_LIMIT),
}

// query : une requête Mongoose (find) déjà filtrée et triée ; countQuery : le même filtre pour le total
export async function paginate(query, countQuery, { page, limit }, toView) {
  const [documents, total] = await Promise.all([
    query.skip((page - 1) * limit).limit(limit),
    countQuery,
  ])
  return {
    data: documents.map(toView),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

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