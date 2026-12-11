# Relais Diaspora — API

API REST Laravel 13 (PHP 8.4) pour la plateforme de mise en relation diaspora ↔ intervenants
(corridor Togo ↔ France). Auth Sanctum + OTP, demandes/offres/missions, chat sécurisé par
détecteur de contacts, paiement séquestré (escrow) avec webhook PSP signé HMAC, appels
LiveKit, avis et pièces justificatives, back-office de modération.

## Stack

PHP 8.4 · Laravel 13 · Sanctum · Reverb · PostgreSQL 18 · Redis · LiveKit · Pest

## Installation

### Docker (recommandé — voir `../docker-compose.yml`)

```bash
docker compose up -d --build        # depuis la racine du dépôt
docker compose exec app php artisan migrate:fresh --seed
```

Le conteneur `app` bind-mount `api/` : `api/.env` doit pointer vers les services Docker :

```env
DB_HOST=postgres
DB_USERNAME=relais
DB_PASSWORD=relais_dev
DB_DATABASE=relais_diaspora
REDIS_HOST=redis
REDIS_PASSWORD=
```

### Local sans Docker

```bash
composer install
cp .env.example .env
php artisan key:generate
# .env : DB_CONNECTION=sqlite, DB_DATABASE=database/database.sqlite,
#        CACHE_STORE=database, QUEUE_CONNECTION=database, BROADCAST_CONNECTION=log
touch database/database.sqlite
php artisan migrate:fresh --seed
php artisan serve
```

## Tests

```bash
php artisan test              # 65 tests Pest (SQLite en mémoire)
php artisan test --filter=MissionTest
vendor/bin/pint --test        # lint (CI l'exige)
```

Couverture : auth/OTP, requests, offers, missions (workflow + concurrence),
messages + ContactDetector (corpus 60 msgs, rappel ≥0.90 / précision ≥0.85),
paiements (escrow, webhook HMAC, litiges), call-token, reviews, documents (anti-IDOR),
admin (validation, alertes, disputes, métriques).

## Variables d'environnement clés

| Variable | Rôle |
|---|---|
| `DB_*`, `REDIS_*` | PostgreSQL / Redis |
| `REVERB_APP_ID/KEY/SECRET`, `REVERB_HOST/PORT/SCHEME` | WebSocket (canal `private-mission.{id}`) |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Tokens d'appel — doivent matcher `infra/livekit/livekit.yaml` |
| `PSP_SECRET` | Secret HMAC des webhooks PSP |
| `FILESYSTEM_DISK` | `local` (privé : `storage/app/private`) pour les documents |

## Routes (`/api/v1`)

### Public

| Méthode | Route | Contrôleur |
|---|---|---|
| POST | `/auth/register` | AuthController@register (throttle 10/min) |
| POST | `/auth/login` | AuthController@login |
| POST | `/auth/otp/verify` | AuthController@otpVerify |
| GET | `/locations?type=pays\|ville\|quartier&parent_id=` | LocationController@index |
| POST | `/webhooks/psp` | PaymentController@webhook (HMAC, throttle 60/min) |

### Authentifié (Sanctum)

| Méthode | Route | Rôle |
|---|---|---|
| POST | `/auth/logout`, GET `/auth/me` | session |
| GET/POST | `/requests`, GET/PATCH/DELETE `/requests/{id}` | demandes |
| POST | `/requests/{id}/offers` | déposer une offre (20/min) |
| POST | `/offers/{id}/accept`, `/offers/{id}/withdraw` | matching |
| GET | `/missions`, GET `/missions/{id}` | suivi (inclut `review`) |
| POST | `/missions/{id}/steps`, `/missions/{id}/remise` | workflow |
| GET/POST | `/missions/{id}/messages` | chat + ContactDetector (60/min) |
| POST/GET | `/payments`, GET `/payments/{id}` | escrow |
| POST | `/payments/{id}/confirm-reception`, `/confirm-payout`, `/dispute` | double confirmation / litige |
| POST | `/missions/{id}/call-token` | token LiveKit (membres uniquement) |
| POST | `/missions/{id}/review` | avis client post-clôture (10/min, 1/mission) |
| POST/GET | `/documents`, GET `/documents/{id}/file` | pièces (upload ≤5 Mo, EXIF strip, anti-IDOR) |

### Admin (`role:responsable,admin`)

`GET /admin/accounts` · `POST /admin/accounts/{user}/validate` ·
`GET /admin/documents` · `POST /admin/documents/{id}/decide` ·
`GET /admin/documents/{id}/file` · `GET /admin/alerts` ·
`POST /admin/alerts/{id}/resolve` · `GET /admin/disputes` ·
`POST /admin/disputes/{payment}/decide` · `GET /admin/moderation/metrics`

## Sécurité implémentée

- **ContactDetector** (`app/Services/ContactDetector.php`) : scoring regex sur chaque message
  et commentaire d'avis → masquage `***` + `Alert` admin si coordonnées.
  Évaluation : `scripts/detect-eval.py` (à la racine) + `docs/securite/corpus-resultats.md`.
- **Webhook PSP** : signature HMAC vérifiée avant tout traitement.
- **Paiement** : séquestre jusqu'à double confirmation (réception client + payout).
- **Documents** : disque privé, re-encodage GD pour suppression EXIF, téléchargement
  réservé au propriétaire et à l'admin.
- **Autorisation** : ownership vérifié dans chaque contrôleur (client/intervenant/admin
  selon la ressource), middleware `role:` pour l'admin.
- **Concurrence** : `lockForUpdate` sur les transitions critiques (acceptation d'offre,
  paiement) — pas de check-then-act.

## Structure

```
app/
  Http/Controllers/   # un contrôleur par ressource
  Http/Middleware/    # EnsureRole
  Http/Requests/      # FormRequests (validation)
  Models/             # Eloquent + relations
  Services/           # ContactDetector
  Events/             # MessageSent (broadcast Reverb)
database/
  migrations/         # 15 migrations (geo, users, requests, offers, missions,
                      # steps, messages, alerts, payments, payment_entries,
                      # reviews, user_documents, otps, tokens)
  seeders/            # GeoSeeder (TG/FR + villes + quartiers), DemoUsersSeeder
routes/api.php        # toutes les routes /api/v1
openapi.yaml          # contrat API (source de vérité front/back)
tests/                # Pest : Feature + Unit + Corpus
```

## CI

`.github/workflows/ci.yml` : `pint --test` + `php artisan test` (PHP 8.4, sqlite)
et gitleaks (secrets) sur chaque PR.
