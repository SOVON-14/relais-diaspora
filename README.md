# Relais Diaspora

Plateforme web (PWA) de services à distance entre la diaspora et les intervenants
sur place : publication de demandes (courses, services, maison vide, construction),
offres, suivi de mission en temps réel, chat protégé contre le partage de contacts,
appels audio et paiement séquestré à double confirmation.

## Stack

- **API** : PHP 8.4 · Laravel 13 · Sanctum · Reverb · PostgreSQL 18 · Redis
- **Front** : React · TypeScript · Vite · Tailwind · TanStack Query · vite-plugin-pwa
- **Appels** : LiveKit (WebRTC)
- **Infra** : Docker Compose (réseaux edge/app/data) · Nginx · ModSecurity + OWASP CRS
- **Tests** : Pest · Vitest · Playwright · Bruno · GitHub Actions

## Démarrage

```bash
docker compose up -d
# front : http://localhost:5173 — api : http://localhost:8000/api/v1
```

Comptes de démonstration : voir `docs/exploitation/` (à compléter).

## Documentation

- `docs/modélisation/` — MCD / MLD (Merise)
- `docs/architecture/` — architecture système
- `docs/conception/` — personas, user stories, cas d'utilisation (à venir)
- `docs/structure-projet.md` — arborescence du dépôt
