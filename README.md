# Relais Diaspora

Plateforme web (PWA) de services à distance entre la diaspora et les intervenants
sur place : publication de demandes (courses, démarches, maison vide, construction),
offres, suivi de mission en temps réel, chat protégé contre le partage de contacts,
appels audio et paiement séquestré à double confirmation.

Corridor produit : **Togo ↔ France**.

## Stack

- **API** : PHP 8.4 · Laravel 13 · Sanctum · Reverb (WebSocket) · PostgreSQL 18 · Redis
- **Front** : React 19 · TypeScript · Vite · Tailwind 4 (scaffold — voir `front/README.md`)
- **Appels** : LiveKit (WebRTC)
- **Infra** : Docker Compose (réseaux edge/app/data) · Nginx · ModSecurity + OWASP CRS
- **Tests** : Pest (65 tests) · Bruno (collection API) · GitHub Actions (Pint + Pest + gitleaks)

## Architecture Docker

8 services, 3 réseaux :

| Service | Rôle | Réseau |
|---|---|---|
| `nginx` | Reverse proxy, port **8080** → 80 | edge, app |
| `waf` | ModSecurity + OWASP CRS, port **80** → nginx | edge (profil `waf`, inactif par défaut) |
| `app` | Laravel (`php artisan serve`), PHP 8.4 | app, data |
| `reverb` | WebSocket (`php artisan reverb:start`), pcntl requis | app, data |
| `worker` | Queue Laravel | app, data |
| `postgres` | PostgreSQL 18 | data (`internal: true` — aucun port publié) |
| `redis` | Redis 7 | data (`internal: true`) |
| `livekit` | Serveur WebRTC, ports 7880-7881 + UDP 50000-50100 | edge, app |

## Prérequis : DEUX fichiers `.env`

Compose lit le `.env` **racine** (variables `${DB_*}` pour initialiser postgres) ;
Laravel lit `api/.env` (bind-mounté dans le conteneur). Les deux doivent être cohérents.

```bash
# .env racine — pilote POSTGRES_* du conteneur
DB_DATABASE=relais_diaspora
DB_USERNAME=relais
DB_PASSWORD=relais_dev

# api/.env — copié depuis api/.env.example puis ajusté pour Docker :
DB_HOST=postgres
DB_USERNAME=relais
DB_PASSWORD=relais_dev
DB_DATABASE=relais_diaspora
REDIS_HOST=redis
REDIS_PASSWORD=
```

> ⚠️ `POSTGRES_*` ne s'applique **qu'au premier démarrage** du volume `pgdata`.
> Changer le mot de passe après coup impose `docker compose down -v` (perte des données).

## Démarrage

```bash
docker compose up -d --build
docker compose exec app php artisan migrate:fresh --seed
```

| Accès | URL |
|---|---|
| API via nginx (dev) | http://localhost:8080/api/v1 |
| API via WAF (ModSecurity, DetectionOnly) | `docker compose --profile waf up -d` puis http://localhost/api/v1 |
| WebSocket Reverb | ws://localhost:8080/app/{REVERB_APP_KEY} |
| LiveKit (appels) | ws://localhost:7880 (clé `devkey`, voir `infra/livekit/livekit.yaml`) |
| PostgreSQL / Redis | **aucun port publié** (réseau `data` interne) |

Comptes de démo (mot de passe `password`) : `client@`, `intervenant@`,
`responsable@`, `admin@relais-diaspora.local`.

Commandes utiles : `make up|down|logs|test|migrate|app` (voir `Makefile`).

### Dépannage Docker courant

| Symptôme | Cause | Fix |
|---|---|---|
| 502 / Empty reply après recréation d'`app` | nginx figeait l'IP (corrigé par `resolver 127.0.0.11`) | `docker compose restart nginx` sur les vieilles images |
| reverb `Exited`, `SIGINT` undefined | extension pcntl absente | rebuild avec le Dockerfile actuel (`docker-php-ext-install pcntl`) |
| `password authentication failed` | `.env` racine absent ou volume initialisé avec d'autres creds | aligner les deux `.env`, `down -v` si besoin |
| `mkdir ... file exists` sur un volume | corruption WSL2 | `docker compose down && docker volume rm relais-diaspora_<vol>` |
| apt-get hang des heures | réseau Docker Desktop | restart Docker Desktop |

## API — vue d'ensemble

Préfixe `/api/v1`. Contrat complet : `api/openapi.yaml`. Collection de test : `bruno/`.

- **Public** : `POST /auth/register|login|otp/verify`, `GET /locations`, `POST /webhooks/psp` (HMAC)
- **Auth Sanctum** : demandes (`requests`), offres (`offers`), missions + étapes + remise,
  chat `messages` (ContactDetector), `payments` (escrow, double confirmation, litige),
  `call-token` LiveKit, `review`, `documents`
- **Admin** (`role:responsable,admin`) : validation comptes, file documents,
  alertes de contact, litiges, métriques de modération

Détail complet des routes : `api/README.md`.

## Sécurité (ce qui est en place)

- **Chat** : `ContactDetector` (regex email/téléphone/WhatsApp/réseaux + mots-clés FR)
  masque les coordonnées et crée une `Alert` admin. Corpus de 60 messages labellisés,
  rappel/précision mesurés à 1.000/1.000 — `docs/securite/corpus-resultats.md`,
  `scripts/detect-eval.py` pour réévaluer.
- **Paiement** : escrow, webhook PSP signé HMAC, double confirmation client/intervenant.
- **Documents** : disque privé, EXIF supprimés à l'upload (re-encodage GD), anti-IDOR.
- **Périmètre** : WAF ModSecurity/OWASP CRS en `DetectionOnly` (mode détection → blocage à J7).
- **Rate limiting** : throttle sur auth (10/min), création (20/min), messages (60/min), avis (10/min).
- **CI** : Pint + Pest + gitleaks à chaque PR.

## Frontend

`front/` = scaffold Vite + React + TypeScript + Tailwind 4 + DM Sans (PR #2/#3).
Aucune page ni client API pour l'instant — le contrat à consommer est `api/openapi.yaml`.

## Documentation

- `docs/modelisation/` — MCD / MLD (Merise)
- `docs/architecture/` — architecture système
- `docs/dictionnaire-donnees.md` — dictionnaire de données (référentiels pays/villes/quartiers)
- `docs/securite/` — résultats corpus, évaluation du détecteur
- `docs/exploitation/` — rapports de journal (gitignoré, local)
- `api/openapi.yaml` — contrat API
- `bruno/` — collection de requêtes
