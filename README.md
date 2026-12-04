# Relais Diaspora

Plateforme web (PWA) de services a distance entre la diaspora et les intervenants
sur place : publication de demandes (courses, services, maison vide, construction),
offres, suivi de mission en temps reel, chat protege contre le partage de contacts,
appels audio et paiement sequestre a double confirmation.

## Stack

- **API** : PHP 8.4 · Laravel 13 · Sanctum · Reverb · PostgreSQL 18 · Redis
- **Front** : React · TypeScript · Vite · Tailwind · TanStack Query · vite-plugin-pwa
- **Appels** : LiveKit (WebRTC)
- **Infra** : Docker Compose (reseaux edge/app/data) · Nginx · ModSecurity + OWASP CRS
- **Tests** : Pest · Vitest · Playwright · Bruno · GitHub Actions

## Demarrage (Docker)

```bash
cp api/.env.example api/.env
docker compose up -d --build
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate:fresh --seed
```

| Acces | URL |
|---|---|
| API via WAF (ModSecurity, DetectionOnly) | http://localhost/api/v1 |
| API via nginx (dev, contourne le WAF) | http://localhost:8080/api/v1 |
| WebSocket Reverb | ws://localhost:8080/app/{REVERB_APP_KEY} |
| LiveKit (appels) | ws://localhost:7880 |
| PostgreSQL / Redis | **aucun port publie** (reseau `data` interne) |

Comptes de demo (mot de passe `password`) : `client@`, `intervenant@`,
`responsable@`, `admin@relais-diaspora.local`.

Commandes utiles : `make up|down|logs|test|migrate|app` (voir `Makefile`).

### Sans Docker (dev local)

PHP local + SQLite : `.env` avec `DB_CONNECTION=sqlite`,
`DB_DATABASE=database/database.sqlite`, `CACHE_STORE=database`,
`QUEUE_CONNECTION=database`, `BROADCAST_CONNECTION=log`, puis
`php artisan migrate:fresh --seed && php artisan serve`.

## Documentation

- `docs/modelisation/` — MCD / MLD (Merise)
- `docs/architecture/` — architecture systeme
- `docs/conception/` — personas, user stories, cas d'utilisation (a venir)
- `docs/structure-projet.md` — arborescence du depôt
