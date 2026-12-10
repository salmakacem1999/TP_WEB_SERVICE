import Joi from 'joi'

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
