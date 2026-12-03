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

## Demarrage

```bash
docker compose up -d
# front : http://localhost:5173 — api : http://localhost:8000/api/v1
```

Comptes de demonstration : voir `docs/exploitation/` (a completer).

## Documentation

- `docs/modelisation/` — MCD / MLD (Merise)
- `docs/architecture/` — architecture systeme
- `docs/conception/` — personas, user stories, cas d'utilisation (a venir)
- `docs/structure-projet.md` — arborescence du depôt
