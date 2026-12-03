# Relais Diaspora — Architecture systeme complete

Document d'architecture du projet (cahier des charges, section 06). Complete le dossier de conception : `docs/modelisation/` (MCD/MLD).

---

## 1. Vue d'ensemble

Monolithe modulaire **API d'abord**, decoupe en 5 modules metier : **Identite, Demandes, Messagerie, Moderation, Paiement**. Le front est une PWA React installable, pensee mobile d'abord, qui consomme la même API qu'une future application mobile.

```
Acteurs : CLIENT · INTERVENANT · RESPONSABLE · ADMIN
Clients  : PWA React (aujourd'hui) — application mobile (plus tard, même API)
```

---

## 2. Architecture logique — modules et couches

### 2.1 Modules metier (bounded contexts internes)

| Module | Responsabilites | Tables principales |
|---|---|---|
| **Identite** | inscription, login, OTP simule, rôles, validation des intervenants, pieces | users, otps, user_documents |
| **Demandes** | moteur unique 4 types (course, service, maison, construction), offres, choix | requests, offers, missions |
| **Messagerie** | chat rattache a la mission, detection de contacts, journalisation | messages, alerts |
| **Moderation** | back-office : validation comptes, file d'alertes, litiges, restrictions | alerts, users.statut |
| **Paiement** | sequestre simule, simulateur PSP, webhook HMAC, journal immuable, litiges | payments, payment_entries |

### 2.2 Couches (dans chaque module)

```
Presentation   : Form Requests, API Resources (serialisation sans contacts), Policies
Cas d'usage    : Actions/Services (ex. AccepterOffre, PayerMission, FiltrerMessage)
Domaine        : Entites, machines a etats (Mission, Payment), regles de gestion
Infrastructure : Eloquent, stockage disque prive, Reverb, files Redis, PSP simule
```

Regle : la couche domaine ne connaît ni HTTP ni Eloquent — testable unitairement (Pest).

### 2.3 API

- Prefixe `/api/v1`, authentification **Laravel Sanctum** (jetons web + mobile revocables).
- Contrat **OpenAPI** (`openapi.yaml`) ecrit avant le code — c'est la reference front et future mobile.
- Endpoints minimaux (CDC §06) : `auth/register|login`, `requests` CRUD, `requests/{id}/offers`, `missions/{id}/steps|messages|call-token`, `payments` + `confirm`, `webhooks/psp`.
- **API Resources** : jamais d'email/telephone dans les reponses vers d'autres utilisateurs — un test automatise le prouve.

---

## 3. Architecture de deploiement

Trois reseaux Docker cloisonnes ; seuls le WAF et LiveKit publient des ports.

```
CLIENTS (navigateur / mobile)
   │ HTTPS · WebSocket · WebRTC
   ▼
┌─ ReSEAU « EDGE » ─────────────────────────────────────────┐
│  WAF (ModSecurity + OWASP CRS)  →  Nginx                   │
│  LiveKit (SFU, appels audio, hors WAF)                    │
└───────────────────────────────────────────────────────────┘
   │
   ▼
┌─ ReSEAU « APP » (prive) ──────────────────────────────────┐
│  API Laravel (/api/v1) · Reverb (WebSocket)               │
│  Worker (queues) · Simulateur PSP                         │
└───────────────────────────────────────────────────────────┘
   │
   ▼
┌─ ReSEAU « DATA » (internal: true, aucun port publie) ─────┐
│  PostgreSQL 18 · Redis · Volume prive (photos/reçus)      │
└───────────────────────────────────────────────────────────┘
```

### Schema detaille

![Architecture systeme](diagrams/Architecture-Systeme.png)

### Rôle de chaque conteneur

| Conteneur | Rôle | Ports |
|---|---|---|
| `waf` | ModSecurity + OWASP CRS, niveau paranoia 1 ; DetectionOnly a J2 puis blocage (On) a J7 | 443 public |
| `nginx` | sert la PWA buildee, reverse proxy `/api` et `/websocket` vers l'API/Reverb | interne |
| `livekit` | serveur SFU WebRTC pour l'appel audio ; jetons courts par appel ; TURN masque les IP | LiveKit publics |
| `api` | Laravel : HTTP `/api/v1` + Reverb (WebSocket) | interne |
| `worker` | `php artisan queue:work` : webhooks, relances OTP, notifications | — |
| `psp-simulator` | simulateur de prestataire de paiement : emet des webhooks signes HMAC (succes, echec, retard, rejeu) | interne |
| `postgres` | base metier + journal `payment_entries` | interne |
| `redis` | cache, sessions, files Laravel | interne |
| `front` | build statique de la PWA (Nginx ou service Node) | via Nginx |

### Fichiers Docker

- `Dockerfile.api` : PHP 8.4-FPM + extensions PG, images ; utilisateur non root.
- `Dockerfile.front` : Node 24 build Vite → nginx serving + proxy.
- `Dockerfile.waf` : image `owasp/modsecurity-crs:4.25-lts-nginx` avec `modsec-crs` en frontal.
- `docker-compose.yml` : 3 reseaux (`edge`, `app`, `data`), healthchecks, `internal: true` sur `data`.
- `.env.example` : toutes les variables, **jamais de secret commite** (gitleaks en CI).

---

## 4. Flux metier de bout en bout

### 4.1 Demande → mission → paiement

```
CLIENT                          API                              PSP-SIM / DB
  │ POST /requests (type=course)  │                                │
  │──────────────────────────────▶│ validation Form Request          │
  │                                │ detecteur contacts (description)│
  │                                │───────────────────────────────▶│ requests + messages flagges
  │ GET /requests (annuaire)       │                                │
  │◀───────────────────────────────│ offres visibles (sans contacts) │
INTERVENANT                      │                                │
  │ POST /requests/{id}/offers     │ prix, delai, message filtre     │
  │──────────────────────────────▶│───────────────────────────────▶│ offers (statut=proposee)
CLIENT                           │                                │
  │ POST /offers/{id}/accept       │ transaction : offre→acceptee,   │
  │──────────────────────────────▶│ autres→refusee, mission creee,  │
  │                                │ code_remise OTP hashe           │
  │                                │───────────────────────────────▶│ missions + requests.attribuee
  │ GET /missions/{id}/messages    │ Echo notifie « nouveau message »│
  │◀───────────────────────────────│ (contenu via API, filtre)       │
  │ POST /missions/{id}/steps      │ preuves photo (disque prive,    │
  │──────────────────────────────▶│ EXIF supprimees, horodatage srv)│
  │ POST /payments                 │ idempotency_key, montant fige   │
  │──────────────────────────────▶│───────────────────────────────▶│ payments(initie)
  │                                │ PSP webhook signe HMAC ───────▶│ attente_fonds → sequestre
  │ POST /payments/{id}/confirm    │ client valide la remise (OTP)   │
  │──────────────────────────────▶│───────────────────────────────▶│ versement_envoye
  │                                │ intervenant confirme reception  │
  │                                │───────────────────────────────▶│ cloture + payment_entries
```

### 4.2 Chat protege

1. Le client tape un message → `POST /missions/{id}/messages`.
2. Le **detecteur** (normalisation → regles/dictionnaire → score → decision → journal) tourne **avant** diffusion.
3. Si coordonnees detectees : `contenu_affiche` masque (`***`), `flag_contact=true`, `ALERTE` creee pour le responsable.
4. Le message est stocke (`contenu` brut pour preuve, `contenu_affiche` pour lecture).
5. Reverb emet une notification « nouveau message » ; le contenu est re-fetche via l'API (le WAF n'inspecte pas le WebSocket — le chat **transite par l'API**, la notification ne porte que l'ID).

### 4.3 Appel audio

1. `POST /missions/{id}/call-token` → le serveur verifie que l'appelant est participant de la mission et delivre un **jeton LiveKit de courte duree**.
2. Le SDK LiveKit côte PWA rejoint la room ; le pseudonyme est affiche, jamais le vrai nom.
3. Le media WebRTC passe par LiveKit (SFU) avec **TURN** pour masquer les IP ; aucun enregistrement.

### 4.4 Litige

Depuis `sequestre` (contestation) ou `attente_confirmation` (non reçu / 72 h) : `payments.statut=litige` → le responsable tranche via le back-office → `versement` ou `remboursement` → decision tracee dans `alerts.decision` + `payment_entries`.

---

## 5. Securite transverse

| Domaine | Mise en œuvre | Preuve |
|---|---|---|
| Acces | Sanctum, jetons revocables, Policies par rôle **et** par objet (BOLA), tests d'acces interdit | Pest : chaque route testee avec un non-ayant-droit → 403 |
| Entrees | Form Requests, validation serveur, protection injection/XSS/CSRF, en-têtes de securite | Tests Pest + headers middleware |
| Abus | rate limiting sur login, OTP, chat, paiement | `throttle` Laravel + test 429 |
| WAF | ModSecurity + CRS niveau 1 : SQLi/XSS de test → 403 ; parcours legitimes intacts ; exclusions ciblees documentees | journal WAF en preuve |
| Fichiers | type/taille contrôles, EXIF supprimees, disque prive servi apres contrôle des droits | test upload |
| Secrets | `.env` jamais commite, `gitleaks` en CI, images non-root | pipeline CI |
| Donnees personnelles | loi togolaise 2019-0148 : consentement a l'inscription (`consentement_le`), finalite affichee, suppression sur demande (`deleted_at` + anonymisation) | dossier securite |
| Menaces | tableau STRIDE pour chat, appel, paiement (usurpation, deni de service, falsification, divulgation, elevation de privileges, rejeu) | doc conception |

**Limites connues du WAF** : il n'inspecte ni le WebSocket ni le WebRTC → le chat passe par l'API et chaque message est revalide côte serveur ; le WAF ne remplace jamais la validation metier.

---

## 6. Temps reel et PWA

- **Chat/notifications** : Laravel **Reverb** (WebSocket) + Echo côte React ; TanStack Query pour la synchro REST.
- **PWA** : `vite-plugin-pwa` (Workbox) — manifest, service worker, cache des requêtes GET, page hors connexion, missions consultables sans reseau (IndexedDB pour le dernier etat).
- **Accessibilite** : Lighthouse ≥ 90 — contrastes, labels, focus, navigation clavier.
- **Appel** : WebRTC via LiveKit SDK ; HTTPS ou localhost obligatoire (contexte securise).

---

## 7. Qualite, tests, CI/CD

| Outil | Rôle | Declencheur |
|---|---|---|
| Pest | tests unitaires + API (transitions paiement, droits, detection corpus) | CI a chaque PR |
| Vitest | composants React, detecteur côte front | CI |
| Playwright | E2E : parcours course complet + message bloque (2 minimum) | CI |
| Lighthouse CI | audit PWA ≥ 90 | CI (rapport) |
| Pint / Larastan / ESLint | style PHP / analyse statique / lint JS | CI |
| gitleaks / Trivy | secrets / vulnerabilites images | CI |
| GitHub Actions | pipeline : lint → tests → build images → Trivy | PR + main |

**Deploiement** : `docker compose up` = une commande (critere CDC) ;healthchecks sur chaque service ; procedure de retour arriere documentee (J8).

---

## 8. Choix d'architecture (ADR resumes)

| ADR | Decision | Alternative ecartee | Pourquoi |
|---|---|---|---|
| ADR-01 | Monolithe modulaire Laravel | microservices | 8 jours, un binôme ; modules = dossiers + boundaries propres, migration possible plus tard |
| ADR-02 | Sanctum (jetons) | JWT custom / OAuth | fourni par Laravel, revocable, couvre web + mobile |
| ADR-03 | `requests.details` jsonb | 4 tables filles par type | CDC « un seul moteur » ; validation Form Request par type ; migration triviale si besoin |
| ADR-04 | Detection par regles + dictionnaire | classifieur Python (bonus C) | seuils 90/85 atteignables sans ML ; Python reste un bonus |
| ADR-05 | LiveKit self-hosted en dev | LiveKit Cloud | contrôle, pas de coût, conteneur local ; bascule cloud si HTTPS en ligne |
| ADR-06 | Chat via API REST + Reverb notifications | chat 100 % WebSocket | le WAF n'inspecte pas WS ; revalidation serveur obligatoire de toute façon |
| ADR-07 | PSP simule interne | Stripe/Flutterwave sandbox | exigence CDC : simulateur a nous, webhooks signes HMAC |

---

*Documents lies : `docs/modelisation/` (MCD/MLD, processus), `docs/architecture/diagrams/Architecture-Systeme.{png,svg,pdf}`, source `generate_architecture.py`.*
