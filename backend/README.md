# Smart Parking · backend

Ce dossier contient deux choses :

| Quoi | Fichiers | Utilisé par |
|---|---|---|
| **Les 6 microservices + l'API Gateway** (projet du module, MVC, MongoDB, RabbitMQ, Docker) | `api-gateway/`, `auth-service/` … `device-service/`, `docker-compose.yml`, `scripts/demo.js` | la console `frontend/` (une page par entité) |
| L'ancien serveur unique (Express + SQLite) | `server.js`, `db.js`, `docs.js`, `test/` | le site en ligne actuel, l'app mobile `/app` et la borne ESP32, jusqu'à la migration |

Le frontend de chaque entité est dans [`../frontend/`](../frontend/).

| Service | Port | Base | Entité | Frontend | Responsable |
|---|---|---|---|---|---|
| api-gateway | 3000 | | point d'entrée unique | `frontend/overview/` | Arij Abidi |
| auth-service | 3001 | auth_db | User | `frontend/auth/` | Arij Abidi |
| client-service | 3002 | client_db | Client | `frontend/clients/` | Med Mohamed Ammari |
| card-service | 3003 | card_db | Card | `frontend/cards/` | Ali Sandli |
| visit-service | 3004 | visit_db | Visit | `frontend/visits/` | Asitou Diakite |
| payment-service | 3005 | payment_db | Payment | `frontend/payments/` | Med Omar Selmi |
| device-service | 3006 | device_db | Device | `frontend/devices/` | Youssef Timoumi |

## Démo sans la borne ESP32

`simulator.js` (ancien serveur) joue la borne depuis Postman : scan d'une carte, voitures, pluie. Clé `SIM_KEY` dans
`backend/.env.server` (non commité). Mode d'emploi : [`../postman/README.md`](../postman/README.md).

## Démarrer (une commande)

```bash
cd backend
cp .env.example .env          # puis mettre de vraies valeurs (secrets, mot de passe admin)
docker compose up -d --build  # 10 conteneurs : mongodb, rabbitmq, 6 services, gateway, frontend
```

- **Console (frontend)** : http://localhost:8080 (connexion avec `ADMIN_EMAIL` / `ADMIN_PASSWORD` du `.env`)
- Gateway (API, ESP32, app mobile) : http://localhost:3000 · état : http://localhost:3000/health
- RabbitMQ (files, messages) : http://localhost:15672 (guest / guest)
- MongoDB (Compass) : `mongodb://localhost:27018`
- Arrêter : `docker compose down` (les données restent dans le volume `smart-parking_mongo-data`)

Le dossier `frontend/` est monté dans le conteneur nginx : une modification d'un fichier du frontend se voit
en rechargeant la page, sans reconstruire.

## Démo pour le professeur

```bash
node scripts/demo.js
```

Le script joue un scénario complet à travers la gateway et vérifie chaque réponse (23 vérifications) :
connexion ADMIN (JWT), compte AGENT en lecture seule, client, carte, refus (carte inconnue, solde 0, sans clé
d'appareil), recharge, heartbeat de la borne, entrée puis sortie facturée, historique RECHARGE / DEBIT écrit depuis
RabbitMQ, journal des visites, carte bloquée. Ensuite, ouvrir la console : chaque page montre ces données.

À montrer aussi :
- `docker compose stop client-service` → la page Clients affiche « Service indisponible », tout le reste marche
  (les cartes s'affichent sans le nom du client). `docker compose start client-service` pour revenir.
- `docker compose stop payment-service`, faire 2 recharges depuis la page Cartes, voir les 2 messages qui attendent
  dans RabbitMQ (onglet *Queues*), `docker compose start payment-service` → les 2 recharges apparaissent dans Paiements.
- Arrêter d'envoyer des heartbeats → la borne passe « Hors ligne » sur la page Bornes ESP32 (environ 20 s).

## Structure MVC (identique dans chaque service)

```
<service>/src/
  server.js      démarrage (MongoDB, RabbitMQ, tâches de démarrage, HTTP)
  app.js         Express : json, cors, routes, /health, 404, erreurs
  config.js      variables d'environnement
  models/        M · schémas Mongoose (validation, index)
  views/         V · forme des réponses JSON
  controllers/   C · logique des routes
  routes/        URL -> middlewares -> contrôleur
  middleware/    auth (JWT, rôles, clé d'appareil, clé de service), validate, errors
  events.js      RabbitMQ (exchange parking.events)
```

Côté navigateur, chaque entité suit le même découpage : `frontend/<entité>/<entité>.model.js` (appels API),
`.view.js` (affichage), `.controller.js` (état et actions), avec le noyau commun `frontend/shared/`.

## API (via la gateway, port 3000)

| Méthode | URL | Service | Accès |
|---|---|---|---|
| POST | `/api/auth/login` · GET `/api/auth/me` | auth | public · jeton |
| GET POST · GET PUT DELETE | `/api/users` · `/api/users/:id` | auth | ADMIN |
| GET POST · GET PUT DELETE | `/api/clients` · `/api/clients/:id` | client | lecture ADMIN/AGENT, écriture ADMIN |
| GET POST · GET PATCH | `/api/cards` · `/api/cards/:uid` | card | lecture ADMIN/AGENT, écriture ADMIN |
| POST | `/api/cards/:uid/recharge` | card | ADMIN |
| PATCH | `/api/cards/:uid/debit` | card | service (`x-service-key`) |
| POST | `/api/access` | visit | borne (`x-device-key`) |
| GET | `/api/visits` · `/api/visits/:id` · `/api/cards/:uid/visits` | visit | jeton |
| GET | `/api/payments` · `/api/payments/summary` · `/api/payments/:id` · `/api/cards/:uid/payments` | payment | jeton |
| POST | `/api/devices/:id/heartbeat` | device | borne (`x-device-key`) |
| GET · PATCH DELETE | `/api/devices` · `/api/devices/:id` | device | jeton · ADMIN |

Erreurs : `{ "error": "CARD_BLOCKED", "message": "..." }` avec 400 / 401 / 403 / 404 / 409 / 503.

Événements RabbitMQ (`parking.events`) : `card.recharged` et `visit.closed` → payment-service ;
`device.offline` / `device.online` (pour le futur alert-service).

## L'ancien serveur

```bash
npm install && npm start      # port 3000 par défaut : PORT=3100 si les conteneurs tournent déjà
npm test                      # 12 tests
```

Il sert le dashboard actuel (`frontend/index.html` sur `/home`), l'app mobile (`/app`) et l'API de la borne.
Brancher l'app mobile et le firmware sur les microservices est l'étape suivante, après l'intégration du travail
des 6 étudiants.
