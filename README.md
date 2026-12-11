# Eventoticket

Billetterie en ligne : une API REST (Node.js, Koa, MongoDB) et un client Vue 3 / Quasar.

| Dossier | Contenu |
|---|---|
| [`api/`](api/) | L'API, organisée en modules `auth`, `catalog`, `booking`, `payment` |
| [`client/`](client/) | L'interface web |
| [`openapi.yaml`](openapi.yaml) | Le contrat de l'API (routes, corps, réponses, erreurs) |
| [`postman/`](postman/) | La collection de requêtes pour tester l'API |

## Prérequis

- Node.js 22 ou plus récent (22.12 pour le client)
- Une base MongoDB, locale ou Atlas

## Lancer l'API

```bash
cd api
npm install
cp .env.example .env
```

Dans `.env`, renseignez :

- `MONGO_URI` : mongodb://127.0.0.1:27017/eventoticket ;
- `JWT_ACCESS_SECRET` et `JWT_REFRESH_SECRET` : deux secrets **différents**, générés avec
  `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` ;
- `SEED_PASSWORD` : le mot de passe des comptes de démonstration (12 caractères minimum).

Ensuite :

```bash
npm run seed   # facultatif : remplit la base avec des données de démonstration (efface les données existantes)
npm run dev
```

Vérification : `http://localhost:3000/api/v1/health` répond `{"status":"ok"}`.

Comptes créés par le seed, tous avec le mot de passe `SEED_PASSWORD` :

| E-mail | Rôle |
|---|---|
| `organizer1@eventoticket.test` | Organisateur (Collectif Hangar) |
| `organizer2@eventoticket.test` | Organisateur (Scène Nomade) |
| `user1@eventoticket.test` | Acheteur |
| `user2@eventoticket.test` | Acheteur |

## Lancer le client

Dans un second terminal, avec l'API démarrée :

```bash
cd client
npm install
npm run dev
```

L'application s'ouvre sur `http://localhost:9000`. Cette adresse doit correspondre à `CLIENT_ORIGIN` dans `api/.env`, sinon le navigateur bloque les requêtes (CORS).

## Routes principales

Toutes les routes sont préfixées par `/api/v1`. Le détail de chaque route est dans [`openapi.yaml`](openapi.yaml).

| Méthode | Route | Accès |
|---|---|---|
| `POST` | `/users` | Public : inscription |
| `POST` | `/tokens` | Public : connexion |
| `POST` | `/access-tokens` | Cookie de rafraîchissement : nouveau jeton d'accès |
| `DELETE` | `/tokens` | Public : déconnexion |
| `GET` | `/users/me` | Connecté : mon profil |
| `GET` | `/events`, `/events/:id` | Public : événements publiés |
| `POST` | `/events` | Organisateur |
| `PATCH` | `/events/:id` | Organisateur propriétaire |
| `PUT` | `/events/:id/image` | Organisateur propriétaire (bonus) |
| `GET` | `/users/me/events`, `/users/me/events/:id` | Organisateur |
| `POST` | `/events/:id/bookings` | Connecté |
| `GET` | `/users/me/bookings` | Connecté |
| `GET`, `DELETE` | `/bookings/:id` | Propriétaire de la réservation : détail, annulation |
| `POST` | `/bookings/:id/payments` | Propriétaire de la réservation |
| `GET` | `/users/me/tickets`, `/users/me/tickets/:id` | Connecté |

Le jeton d'accès (15 min) est renvoyé dans le corps et s'envoie dans l'en-tête `Authorization: Bearer …`. Le jeton de rafraîchissement (7 jours) est placé dans un cookie `HttpOnly`, limité au chemin `/api/v1/access-tokens`.

Les erreurs suivent le format Problem Details (`application/problem+json`). Les listes renvoient `{ data, meta }`, avec un `limit` compris entre 1 et 20.

## Tester avec Postman

1. Dans Postman, cliquez sur **Import** et choisissez [`postman/Eventoticket.postman_collection.json`](postman/Eventoticket.postman_collection.json).
2. Dans les variables de la collection, vérifiez `baseUrl` (`http://localhost:3000/api/v1`) et `password` (12 caractères minimum).
3. Lancez les dossiers **dans l'ordre**, avec **Run collection** ou requête par requête. Les requêtes enregistrent elles-mêmes les jetons et les identifiants (`orgToken`, `userToken`, `eventId`, `bookingId`…) pour les suivantes.

| Dossier | Ce qui est testé |
|---|---|
| 0. Santé | L'API répond |
| 1. Comptes et jetons | Inscription, connexion, rafraîchissement, erreurs 400, 401 et 409 |
| 2. Catalogue | Création, publication, modification, filtres, pagination, droits |
| 2b. Image de l'événement | Envoi d'une image, format refusé (415), fichier trop gros (413) |
| 3. Réservations | Réservation, places disponibles, liste paginée |
| 4. Paiement | Carte acceptée ou refusée, paiement en double, changement de prix entre réservation et paiement |
| 5. Billets | Billets émis après paiement, filtre `period=upcoming` ou `past` |
| 6. Déconnexion | Suppression du cookie |

Les e-mails de test (`orga@test.fr`, `acheteur@test.fr`) sont créés par la collection. Avant de la relancer, videz la base ou relancez `npm run seed`, sinon l'inscription répond `409`.

### Cartes de test (paiement simulé)

| Numéro | Résultat |
|---|---|
| `4242424242424242` | Paiement accepté, billets émis |
| `4000000000000002` | Paiement refusé, la réservation reste en attente |

Aucune donnée de carte n'est enregistrée.

### Fichiers pour les requêtes d'image

Les fichiers envoyés par le dossier **2b** sont dans [`postman/fichiers/`](postman/fichiers/) :

- `image-valide.png` : une vraie image PNG ;
- `faux.png` : du texte nommé `.png`, qui doit être refusé (415).

Dans Postman, ouvrez **Settings > General > Working directory** et choisissez le dossier `postman/fichiers`, ou resélectionnez le fichier dans l'onglet **Body** de chaque requête.

`trop-gros.png` n'est pas versionné, à cause de sa taille. Pour tester le `413`, créez un fichier de plus de 2 Mo dans ce dossier :

```bash
node -e "require('fs').writeFileSync('postman/fichiers/trop-gros.png', Buffer.alloc(3 * 1024 * 1024))"
```

Les images envoyées sont enregistrées dans `api/uploads/`. Ce dossier est ignoré par Git.
