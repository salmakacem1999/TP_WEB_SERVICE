import { randomBytes } from 'node:crypto'
import argon2 from 'argon2'
import { config } from './config.js'
import { connectDb, disconnectDb } from './db.js'
import { User } from './modules/auth/user.model.js'
import { Event } from './modules/catalog/event.model.js'
import { Booking } from './modules/booking/booking.model.js'
import { Ticket } from './modules/booking/ticket.model.js'
import { USERS, buildEvents } from './seed-data.js'

const password = process.env.SEED_PASSWORD
if (!password || password.length < 12 || password.length > 128) {
  console.error('SEED_PASSWORD manquant ou invalide dans .env (12 à 128 caractères).')
  process.exit(1)
}

await connectDb(config.mongoUri)

const MODELS = [User, Event, Booking, Ticket]
await Promise.all(MODELS.map((model) => model.deleteMany({})))
await Promise.all(MODELS.map((model) => model.init()))

const users = {}
for (const { key, ...fields } of USERS) {
  users[key] = await User.create({ ...fields, passwordHash: await argon2.hash(password) })
}

const organizers = {
  organizer1: { id: users.organizer1.id, organizationName: users.organizer1.organizationName },
  organizer2: { id: users.organizer2.id, organizationName: users.organizer2.organizationName },
}
const { events, pastSales } = buildEvents(organizers)
const insertedEvents = await Event.insertMany(events)

const DAY = 24 * 60 * 60 * 1000
let ticketCount = 0
for (const sale of pastSales) {
  const event = insertedEvents.find((inserted) => inserted.title === sale.title)
  const paidAt = new Date(event.startsAt.getTime() - 5 * DAY)
  const booking = await Booking.create({
    buyerId: users.user1.id,
    eventId: event.id,
    quantity: sale.quantity,
    unitPriceInCents: event.priceInCents,
    totalInCents: event.priceInCents * sale.quantity,
    status: 'paid',
    billingAddress: { street: '3 place Bellecour', postalCode: '69002', city: 'Lyon' },
    createdAt: paidAt,
    expiresAt: new Date(paidAt.getTime() + config.bookingTtlSeconds * 1000),
  })

  const tickets = Array.from({ length: booking.quantity }, () => ({
    code: randomBytes(16).toString('hex'),
    bookingId: booking.id,
    buyerId: users.user1.id,
    eventId: event.id,
    eventStartsAt: event.startsAt,
    eventEndsAt: event.endsAt,
    holder: { firstName: users.user1.firstName, lastName: users.user1.lastName },
  }))
  await Ticket.insertMany(tickets)
  ticketCount += tickets.length
}

console.log(
  `Seed terminé : ${USERS.length} comptes, ${insertedEvents.length} événements, ` +
    `${pastSales.length} réservations payées, ${ticketCount} billets.`,
)
await disconnectDb()