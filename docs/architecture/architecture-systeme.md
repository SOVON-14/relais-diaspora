# Relais Diaspora — Architecture système complète

Document d'architecture du projet (cahier des charges, section 06). Complète le dossier de conception : `docs/modélisation/` (MCD/MLD).

---

## 1. Vue d'ensemble

Monolithe modulaire **API d'abord**, découpé en 5 modules métier : **Identité, Demandes, Messagerie, Modération, Paiement**. Le front est une PWA React installable, pensée mobile d'abord, qui consomme la même API qu'une future application mobile.

```
Acteurs : CLIENT · INTERVENANT · RESPONSABLE · ADMIN
Clients  : PWA React (aujourd'hui) — application mobile (plus tard, même API)
```

---

## 2. Architecture logique — modules et couches

### 2.1 Modules métier (bounded contexts internes)

| Module | Responsabilités | Tables principales |
|---|---|---|
| **Identité** | inscription, login, OTP simulé, rôles, validation des intervenants, pièces | users, otps, user_documents |
| **Demandes** | moteur unique 4 types (course, service, maison, construction), offres, choix | requests, offers, missions |
| **Messagerie** | chat rattaché à la mission, détection de contacts, journalisation | messages, alerts |
| **Modération** | back-office : validation comptes, file d'alertes, litiges, restrictions | alerts, users.statut |
| **Paiement** | séquestre simulé, simulateur PSP, webhook HMAC, journal immuable, litiges | payments, payment_entries |

### 2.2 Couches (dans chaque module)

```
Présentation   : Form Requests, API Resources (sérialisation sans contacts), Policies
Cas d'usage    : Actions/Services (ex. AccepterOffre, PayerMission, FiltrerMessage)
Domaine        : Entités, machines à états (Mission, Payment), règles de gestion
Infrastructure : Eloquent, stockage disque privé, Reverb, files Redis, PSP simulé
```

Règle : la couche domaine ne connaît ni HTTP ni Eloquent — testable unitairement (Pest).

### 2.3 API

- Préfixe `/api/v1`, authentification **Laravel Sanctum** (jetons web + mobile révocables).
- Contrat **OpenAPI** (`openapi.yaml`) écrit avant le code — c'est la référence front et future mobile.
- Endpoints minimaux (CDC §06) : `auth/register|login`, `requests` CRUD, `requests/{id}/offers`, `missions/{id}/steps|messages|call-token`, `payments` + `confirm`, `webhooks/psp`.
- **API Resources** : jamais d'email/téléphone dans les réponses vers d'autres utilisateurs — un test automatisé le prouve.

---

## 3. Architecture de déploiement

Trois réseaux Docker cloisonnés ; seuls le WAF et LiveKit publient des ports.

```
CLIENTS (navigateur / mobile)
   │ HTTPS · WebSocket · WebRTC
   ▼
┌─ RÉSEAU « EDGE » ─────────────────────────────────────────┐
│  WAF (ModSecurity + OWASP CRS)  →  Nginx                   │
│  LiveKit (SFU, appels audio, hors WAF)                    │
└───────────────────────────────────────────────────────────┘
   │
   ▼
┌─ RÉSEAU « APP » (privé) ──────────────────────────────────┐
│  API Laravel (/api/v1) · Reverb (WebSocket)               │
│  Worker (queues) · Simulateur PSP                         │
└───────────────────────────────────────────────────────────┘
   │
   ▼
┌─ RÉSEAU « DATA » (internal: true, aucun port publié) ─────┐
│  PostgreSQL 18 · Redis · Volume privé (photos/reçus)      │
└───────────────────────────────────────────────────────────┘
```

### Schéma détaillé

![Architecture système](diagrams/Architecture-Systeme.png)

### Rôle de chaque conteneur

| Conteneur | Rôle | Ports |
|---|---|---|
| `waf` | ModSecurity + OWASP CRS, niveau paranoia 1 ; DetectionOnly à J2 puis blocage (On) à J7 | 443 public |
| `nginx` | sert la PWA buildée, reverse proxy `/api` et `/websocket` vers l'API/Reverb | interne |
| `livekit` | serveur SFU WebRTC pour l'appel audio ; jetons courts par appel ; TURN masque les IP | LiveKit publics |
| `api` | Laravel : HTTP `/api/v1` + Reverb (WebSocket) | interne |
| `worker` | `php artisan queue:work` : webhooks, relances OTP, notifications | — |
| `psp-simulator` | simulateur de prestataire de paiement : émet des webhooks signés HMAC (succès, échec, retard, rejeu) | interne |
| `postgres` | base métier + journal `payment_entries` | interne |
| `redis` | cache, sessions, files Laravel | interne |
| `front` | build statique de la PWA (Nginx ou service Node) | via Nginx |

### Fichiers Docker

- `Dockerfile.api` : PHP 8.4-FPM + extensions PG, images ; utilisateur non root.
- `Dockerfile.front` : Node 24 build Vite → nginx serving + proxy.
- `Dockerfile.waf` : image `owasp/modsecurity-crs:4.25-lts-nginx` avec `modsec-crs` en frontal.
- `docker-compose.yml` : 3 réseaux (`edge`, `app`, `data`), healthchecks, `internal: true` sur `data`.
- `.env.example` : toutes les variables, **jamais de secret commité** (gitleaks en CI).

---

## 4. Flux métier de bout en bout

### 4.1 Demande → mission → paiement

```
CLIENT                          API                              PSP-SIM / DB
  │ POST /requests (type=course)  │                                │
  │──────────────────────────────▶│ validation Form Request          │
  │                                │ détecteur contacts (description)│
  │                                │───────────────────────────────▶│ requests + messages flaggés
  │ GET /requests (annuaire)       │                                │
  │◀───────────────────────────────│ offres visibles (sans contacts) │
INTERVENANT                      │                                │
  │ POST /requests/{id}/offers     │ prix, délai, message filtré     │
  │──────────────────────────────▶│───────────────────────────────▶│ offers (statut=proposee)
CLIENT                           │                                │
  │ POST /offers/{id}/accept       │ transaction : offre→acceptee,   │
  │──────────────────────────────▶│ autres→refusee, mission créée,  │
  │                                │ code_remise OTP hashé           │
  │                                │───────────────────────────────▶│ missions + requests.attribuee
  │ GET /missions/{id}/messages    │ Echo notifie « nouveau message »│
  │◀───────────────────────────────│ (contenu via API, filtré)       │
  │ POST /missions/{id}/steps      │ preuves photo (disque privé,    │
  │──────────────────────────────▶│ EXIF supprimées, horodatage srv)│
  │ POST /payments                 │ idempotency_key, montant figé   │
  │──────────────────────────────▶│───────────────────────────────▶│ payments(initie)
  │                                │ PSP webhook signé HMAC ───────▶│ attente_fonds → sequestre
  │ POST /payments/{id}/confirm    │ client valide la remise (OTP)   │
  │──────────────────────────────▶│───────────────────────────────▶│ versement_envoye
  │                                │ intervenant confirme réception  │
  │                                │───────────────────────────────▶│ cloture + payment_entries
```

### 4.2 Chat protégé

1. Le client tape un message → `POST /missions/{id}/messages`.
2. Le **détecteur** (normalisation → règles/dictionnaire → score → décision → journal) tourne **avant** diffusion.
3. Si coordonnées détectées : `contenu_affiche` masqué (`***`), `flag_contact=true`, `ALERTE` créée pour le responsable.
4. Le message est stocké (`contenu` brut pour preuve, `contenu_affiche` pour lecture).
5. Reverb émet une notification « nouveau message » ; le contenu est re-fetché via l'API (le WAF n'inspecte pas le WebSocket — le chat **transite par l'API**, la notification ne porte que l'ID).

### 4.3 Appel audio

1. `POST /missions/{id}/call-token` → le serveur vérifie que l'appelant est participant de la mission et délivre un **jeton LiveKit de courte durée**.
2. Le SDK LiveKit côté PWA rejoint la room ; le pseudonyme est affiché, jamais le vrai nom.
3. Le média WebRTC passe par LiveKit (SFU) avec **TURN** pour masquer les IP ; aucun enregistrement.

### 4.4 Litige

Depuis `sequestre` (contestation) ou `attente_confirmation` (non reçu / 72 h) : `payments.statut=litige` → le responsable tranche via le back-office → `versement` ou `remboursement` → décision tracée dans `alerts.decision` + `payment_entries`.

---

## 5. Sécurité transverse

| Domaine | Mise en œuvre | Preuve |
|---|---|---|
| Accès | Sanctum, jetons révocables, Policies par rôle **et** par objet (BOLA), tests d'accès interdit | Pest : chaque route testée avec un non-ayant-droit → 403 |
| Entrées | Form Requests, validation serveur, protection injection/XSS/CSRF, en-têtes de sécurité | Tests Pest + headers middleware |
| Abus | rate limiting sur login, OTP, chat, paiement | `throttle` Laravel + test 429 |
| WAF | ModSecurity + CRS niveau 1 : SQLi/XSS de test → 403 ; parcours légitimes intacts ; exclusions ciblées documentées | journal WAF en preuve |
| Fichiers | type/taille contrôlés, EXIF supprimées, disque privé servi après contrôle des droits | test upload |
| Secrets | `.env` jamais commité, `gitleaks` en CI, images non-root | pipeline CI |
| Données personnelles | loi togolaise 2019-0148 : consentement à l'inscription (`consentement_le`), finalité affichée, suppression sur demande (`deleted_at` + anonymisation) | dossier sécurité |
| Menaces | tableau STRIDE pour chat, appel, paiement (usurpation, déni de service, falsification, divulgation, élévation de privilèges, rejeu) | doc conception |

**Limites connues du WAF** : il n'inspecte ni le WebSocket ni le WebRTC → le chat passe par l'API et chaque message est revalidé côté serveur ; le WAF ne remplace jamais la validation métier.

---

## 6. Temps réel et PWA

- **Chat/notifications** : Laravel **Reverb** (WebSocket) + Echo côté React ; TanStack Query pour la synchro REST.
- **PWA** : `vite-plugin-pwa` (Workbox) — manifest, service worker, cache des requêtes GET, page hors connexion, missions consultables sans réseau (IndexedDB pour le dernier état).
- **Accessibilité** : Lighthouse ≥ 90 — contrastes, labels, focus, navigation clavier.
- **Appel** : WebRTC via LiveKit SDK ; HTTPS ou localhost obligatoire (contexte sécurisé).

---

## 7. Qualité, tests, CI/CD

| Outil | Rôle | Déclencheur |
|---|---|---|
| Pest | tests unitaires + API (transitions paiement, droits, détection corpus) | CI à chaque PR |
| Vitest | composants React, détecteur côté front | CI |
| Playwright | E2E : parcours course complet + message bloqué (2 minimum) | CI |
| Lighthouse CI | audit PWA ≥ 90 | CI (rapport) |
| Pint / Larastan / ESLint | style PHP / analyse statique / lint JS | CI |
| gitleaks / Trivy | secrets / vulnérabilités images | CI |
| GitHub Actions | pipeline : lint → tests → build images → Trivy | PR + main |

**Déploiement** : `docker compose up` = une commande (critère CDC) ;healthchecks sur chaque service ; procédure de retour arrière documentée (J8).

---

## 8. Choix d'architecture (ADR résumés)

| ADR | Décision | Alternative écartée | Pourquoi |
|---|---|---|---|
| ADR-01 | Monolithe modulaire Laravel | microservices | 8 jours, un binôme ; modules = dossiers + boundaries propres, migration possible plus tard |
| ADR-02 | Sanctum (jetons) | JWT custom / OAuth | fourni par Laravel, révocable, couvre web + mobile |
| ADR-03 | `requests.details` jsonb | 4 tables filles par type | CDC « un seul moteur » ; validation Form Request par type ; migration triviale si besoin |
| ADR-04 | Détection par règles + dictionnaire | classifieur Python (bonus C) | seuils 90/85 atteignables sans ML ; Python reste un bonus |
| ADR-05 | LiveKit self-hosted en dev | LiveKit Cloud | contrôle, pas de coût, conteneur local ; bascule cloud si HTTPS en ligne |
| ADR-06 | Chat via API REST + Reverb notifications | chat 100 % WebSocket | le WAF n'inspecte pas WS ; revalidation serveur obligatoire de toute façon |
| ADR-07 | PSP simulé interne | Stripe/Flutterwave sandbox | exigence CDC : simulateur à nous, webhooks signés HMAC |

---

*Documents liés : `docs/modélisation/` (MCD/MLD, processus), `docs/architecture/diagrams/Architecture-Systeme.{png,svg,pdf}`, source `generate_architecture.py`.*
