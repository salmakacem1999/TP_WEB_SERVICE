// Données de démonstration de l'annexe B, sans accès à la base (donc facile à vérifier).
// Les dates sont calculées à partir du moment du seed : les événements « à venir » le sont toujours.

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

export const USERS = [
  { key: 'organizer1', firstName: 'Camille', lastName: 'Martin', email: 'organizer1@eventoticket.test', role: 'organizer', organizationName: 'Collectif Hangar' },
  { key: 'organizer2', firstName: 'Samir', lastName: 'Benali', email: 'organizer2@eventoticket.test', role: 'organizer', organizationName: 'Scène Nomade' },
  { key: 'user1', firstName: 'Alex', lastName: 'Durand', email: 'user1@eventoticket.test', role: 'user' },
  { key: 'user2', firstName: 'Julie', lastName: 'Moreau', email: 'user2@eventoticket.test', role: 'user' },
]

const PLACES = [
  { city: 'Lyon', postalCode: '69002', venue: 'Le Hangar', street: '12 rue des Docks' },
  { city: 'Nantes', postalCode: '44000', venue: 'La Péniche', street: '4 quai de la Fosse' },
  { city: 'Bordeaux', postalCode: '33000', venue: 'Parc des Rives', street: '1 allée des Platanes' },
  { city: 'Paris', postalCode: '75011', venue: 'La Halle Verte', street: '27 rue des Tanneurs' },
  { city: 'Marseille', postalCode: '13001', venue: 'Le Silo', street: '8 quai du Port' },
  { city: 'Lille', postalCode: '59000', venue: 'La Fabrique', street: '14 rue de Tournai' },
  { city: 'Toulouse', postalCode: '31000', venue: 'Salle des Minimes', street: '5 rue des Fabriques' },
  { city: 'Strasbourg', postalCode: '67000', venue: 'La Citadelle', street: '11 rue du Hohwald' },
]

// 25 événements à venir : 5 par catégorie
const UPCOMING = [
  ['Nuit électro', 'party'], ['Les Voix du fleuve', 'concert'], ['Plein Air Festival', 'festival'],
  ['Soirée années 90', 'party'], ['Jazz sous les arbres', 'concert'], ['Stand-up en cascade', 'show'],
  ['Conférence IA et société', 'conference'], ['Festival des lanternes', 'festival'], ['Cirque des étoiles', 'show'],
  ['Rock au sommet', 'concert'], ['Forum du numérique', 'conference'], ['Bal des voisins', 'party'],
  ['Opéra en plein air', 'show'], ['Rencontres de la photo', 'conference'], ['Printemps électro', 'festival'],
  ['Orchestre symphonique', 'concert'], ['Soirée karaoké géant', 'party'], ["Théâtre d'impro", 'show'],
  ['Journée du design', 'conference'], ['Festival du court-métrage', 'festival'], ['Chants du monde', 'concert'],
  ['Disco Night', 'party'], ['Magie et illusions', 'show'], ['Sommet de la cybersécurité', 'conference'],
  ["Fête de la musique d'hiver", 'festival'],
]

// Événements passés : billets payés par user1
const PAST = [
  { title: "Rétro années 80", category: 'party', organizer: 'organizer1', place: 0, daysAgo: 60, hours: 5, priceInCents: 2000, capacity: 100, sold: 2 },
  { title: "Jazz d'hiver", category: 'concert', organizer: 'organizer2', place: 1, daysAgo: 30, hours: 3, priceInCents: 3000, capacity: 100, sold: 1 },
]

const roundToHour = (time) => new Date(Math.round(time / HOUR) * HOUR)

function makeEvent({ organizers, organizer, title, category, place, startsAt, hours, priceInCents, capacity, availableSeats = capacity, status = 'published' }) {
  const { city, postalCode, venue, street } = PLACES[place]
  return {
    organizerId: organizers[organizer].id,
    organizationName: organizers[organizer].organizationName,
    title,
    description: `${title} à ${venue}, ${city}. Une soirée à ne pas manquer, organisée par ${organizers[organizer].organizationName}.`,
    category,
    venue,
    address: { street, postalCode, city },
    startsAt,
    endsAt: new Date(startsAt.getTime() + hours * HOUR),
    priceInCents,
    capacity,
    availableSeats,
    status,
    imageUrl: null,
  }
}

// organizers : { organizer1: { id, organizationName }, organizer2: { id, organizationName } }
// Renvoie les événements à insérer et les ventes passées (réservations payées de user1).
export function buildEvents(organizers, now = new Date()) {
  const events = []

  // 25 publiés à venir, répartis entre les deux organisateurs, plusieurs villes et catégories
  UPCOMING.forEach(([title, category], i) => {
    events.push(makeEvent({
      organizers, title, category,
      organizer: i % 2 === 0 ? 'organizer1' : 'organizer2',
      place: i % PLACES.length,
      startsAt: roundToHour(now.getTime() + (7 + 6 * i) * DAY),
      hours: 3 + (i % 5) * 2,
      priceInCents: 1500 + (i % 9) * 500,
      capacity: 50 + (i % 6) * 50,
    }))
  })

  // 1 publié à une seule place (scénario R1)
  events.push(makeEvent({
    organizers, title: 'Concert privé : dernière place', category: 'concert', organizer: 'organizer1',
    place: 0, startsAt: roundToHour(now.getTime() + 10 * DAY), hours: 3, priceInCents: 2500, capacity: 1,
  }))

  // 2 brouillons, un par organisateur
  events.push(makeEvent({
    organizers, title: "Brouillon : Festival d'automne", category: 'festival', organizer: 'organizer1',
    place: 3, startsAt: roundToHour(now.getTime() + 60 * DAY), hours: 8, priceInCents: 3500, capacity: 400, status: 'draft',
  }))
  events.push(makeEvent({
    organizers, title: 'Brouillon : Conférence données', category: 'conference', organizer: 'organizer2',
    place: 5, startsAt: roundToHour(now.getTime() + 70 * DAY), hours: 6, priceInCents: 1500, capacity: 150, status: 'draft',
  }))

  // 2 passés, avec des billets payés pour user1 : leurs places vendues ne sont plus disponibles
  const pastSales = []
  for (const past of PAST) {
    events.push(makeEvent({
      organizers, title: past.title, category: past.category, organizer: past.organizer, place: past.place,
      startsAt: roundToHour(now.getTime() - past.daysAgo * DAY), hours: past.hours,
      priceInCents: past.priceInCents, capacity: past.capacity, availableSeats: past.capacity - past.sold,
    }))
    pastSales.push({ title: past.title, quantity: past.sold })
  }

  return { events, pastSales }
}