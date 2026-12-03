# Relais Diaspora — Structure du depôt GitHub

Monorepo : API Laravel + PWA React + infrastructure Docker + documentation.
Convention : `api/` = backend PHP, `front/` = PWA React, `docs/` = conception,
`infra/` = Docker/WAF, `bruno/` = collection API, `.github/` = CI.

```
relais-diaspora/
│
├── README.md                        # lancement en 1 commande + comptes demo
├── LICENSE
├── .gitignore                       # .env, vendor/, node_modules/, storage/, dist/
├── .env.example                     # toutes les variables, jamais de secret
├── docker-compose.yml               # 3 reseaux : edge / app / data
├── Makefile                         # raccourcis (up, down, test, seed)
│
├── api/                             # ── BACKEND : Laravel 13 / PHP 8.4 ──
│   ├── Dockerfile                   # PHP-FPM, user non root
│   ├── composer.json                # sanctum, reverb, telescope? non — pest, pint, larastan
│   ├── artisan
│   ├── phpunit.xml / Pest.php
│   ├── routes/
│   │   ├── api.php                  # /api/v1 : auth, requests, offers, missions, payments, webhooks
│   │   └── channels.php             # Reverb : autorisation channels prives
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/Api/V1/  # Auth, Request, Offer, Mission, Message, Payment, Webhook
│   │   │   ├── Requests/            # Form Requests (validation par type de demande)
│   │   │   ├── Resources/           # API Resources : JAMAIS email/tel expose
│   │   │   └── Middleware/          # throttle, security headers, DetectContact?
│   │   ├── Models/                  # User, Request, Offer, Mission, MissionStep,
│   │   │                            # Message, Alert, Payment, PaymentEntry, Review, Otp, UserDocument
│   │   ├── Policies/                # droits par rôle ET par objet (BOLA)
│   │   ├── Services/                # logique metier en couches :
│   │   │   ├── Demandes/            #   CreateRequest, AcceptOffer (transaction)
│   │   │   ├── Paiement/            #   PaymentStateMachine, PspSimulator, WebhookHandler
│   │   │   ├── Moderation/          #   ContactDetector (normaliser→regles→score→decision)
│   │   │   ├── Messagerie/          #   MessageService (filtre avant diffusion)
│   │   │   └── Livekit/             #   CallTokenService
│   │   ├── StateMachines/           # MissionStatus, PaymentStatus (transitions contrôlees)
│   │   ├── Jobs/                    # webhook relances, notifications, OTP
│   │   ├── Listeners/ + Events/     # MissionAccepted, PaymentStateChanged, ContactDetected
│   │   └── Providers/
│   ├── database/
│   │   ├── migrations/              # 15 tables metier + Sanctum + jobs
│   │   ├── seeders/                 # comptes demo : client, intervenant, responsable, admin
│   │   └── factories/
│   ├── storage/app/private/         # photos, reçus, pieces (disque prive)
│   ├── tests/
│   │   ├── Feature/                 # Pest : auth, requests (4 types), offres,
│   │   │                            # missions, paiement (toutes transitions), webhooks
│   │   ├── Unit/                    # ContactDetector, state machines
│   │   └── Corpus/                  # detection-corpus.json : 60 messages (30/30)
│   ├── openapi.yaml                 # ── CONTRAT D'API (J1) ──
│   ├── composer.lock
│   └── .env.example
│
├── front/                           # ── PWA : React + TS + Vite ──
│   ├── Dockerfile                   # build Vite → nginx
│   ├── package.json                 # react 19, vite, tailwind, router, tanstack-query,
│   │                                # vite-plugin-pwa, laravel-echo, livekit-client
│   ├── vite.config.ts               # PWA manifest + workbox
│   ├── index.html
│   ├── public/
│   │   ├── manifest.webmanifest
│   │   ├── icons/                   # icônes PWA (192, 512, maskable)
│   │   └── offline.html             # page hors connexion
│   ├── src/
│   │   ├── main.tsx / App.tsx       # router + providers (QueryClient, Echo)
│   │   ├── api/                     # client fetch type (openapi → types)
│   │   ├── hooks/                   # useRequests, useMission, useMessages, usePayment
│   │   ├── pages/
│   │   │   ├── auth/                # Login, Register (+ OTP simule)
│   │   │   ├── demands/             # liste, creation (4 types), detail
│   │   │   ├── missions/            # suivi, frise etapes, preuves
│   │   │   ├── chat/                # conversation + avertissements contacts
│   │   │   ├── calls/               # ecran appel LiveKit
│   │   │   ├── payments/            # payer, confirmer, litige
│   │   │   └── admin/               # back-office : comptes, alertes, litiges
│   │   ├── components/              # ui/, DemandCard, StepTimeline, AlertBadge…
│   │   ├── lib/                     # echo.ts, pwa.ts, formatFCFA
│   │   └── types/                   # types generes depuis openapi.yaml
│   ├── tests/
│   │   ├── unit/                    # Vitest : composants, formatage
│   │   └── e2e/                     # Playwright : parcours course, message bloque
│   └── .env.example                 # VITE_API_URL
│
├── infra/                           # ── ReSEAU & PARE-FEU ──
│   ├── nginx/
│   │   ├── default.conf             # sert PWA + proxy /api, /websocket
│   │   └── security-headers.conf
│   ├── waf/
│   │   ├── Dockerfile               # owasp/modsecurity-crs:4.25-lts-nginx
│   │   ├── modsecurity-crs/         # regles CRS, exclusions ciblees documentees
│   │   └── paranoia-exclusions.conf # SQLi/XSS toleres (JSON, wysiwyg) justifies
│   └── livekit/
│       └── livekit.yaml             # config SFU dev (clef dev, TURN)
│
├── bruno/                           # ── COLLECTION API (L3) ──
│   ├── bruno.json
│   ├── Auth/                        # register, login, OTP
│   ├── Requests/                    # CRUD + 4 types
│   ├── Offers/
│   ├── Missions/                    # steps, messages, call-token
│   ├── Payments/                    # pay, confirm, webhook simule
│   └── Admin/                       # validation, alertes, litiges
│
├── docs/                            # ── CONCEPTION & ARCHITECTURE ──
│   ├── modelisation/                # MCD/MLD : contenu.md, Processus-MCD-MLD.docx,
│   │   │                            #   Relais-Diaspora-MCD-MLD.{docx,pdf},
│   │   │                            #   drawio/ (MCD.drawio, MLD.drawio, Comportements.drawio)
│   ├── dictionnaire-donnees.md      # tables + colonnes (source de verite donnees)
│   ├── architecture/                # architecture-systeme.md, architecture-final-corrige.md,
│   │   │                            #   Architecture_finale_Relais_Diaspora_structuree.docx (officiel),
│   │   │                            #   diagrams/, generate_architecture.py
│   ├── adr/                         # 0001-monolithe.md … 0007-psp-simule.md
│   ├── securite/                    # checklist CDC prouvee, STRIDE, corpus resultats
│   ├── conception/                  # personas, user stories, cas d'utilisation
│   └── exploitation/                # guide utilisateur 1 page, procedure retour arriere
│
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                   # lint (pint/eslint/larastan) → tests (pest/vitest)
│   │   │                            # → build images → trivy → playwright → lighthouse
│   │   └── security.yml             # gitleaks a chaque push
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── CODEOWNERS                   # relecture croisee obligatoire
│
├── scripts/
│   ├── dev-up.sh / dev-down.sh      # docker compose + migrate + seed
│   ├── demo-reset.sh                # remet les comptes demo a zero
│   └── detect-eval.py               # calcule rappel/precision sur le corpus (60 msgs)
│
└── tests/                           # tests transverses
    └── security/                    # preuves WAF (SQLi/XSS → 403), pas de contact expose
```

## Regles d'organisation

1. **Une PR = une feature**, relue par l'autre membre (obligatoire avant merge).
2. **Jamais de secret** dans Git : `.env` ignore, `gitleaks` bloque la CI.
3. **Le contrat OpenAPI est la source de verite** : `api/openapi.yaml` modifie → `front/src/types` regenere → collection Bruno a jour.
4. **Branches** : `main` protegee, `feat/Jx-module` par journee/chantier.
5. **Pas de code mort** : ce qui n'est pas branche n'entre pas (modules S/C en fin de sprint seulement).

## Correspondance CDC → structure

| Exigence CDC | Où elle vit |
|---|---|
| API Laravel documentee | `api/` + `api/openapi.yaml` |
| PWA React installable/offline | `front/` (vite-plugin-pwa, offline.html) |
| 4 types de demandes | `requests.type` + `details` jsonb + Form Requests |
| Detection contacts 90/85 | `api/app/Services/Moderation/` + `api/tests/Corpus/` + `scripts/detect-eval.py` |
| Paiement double confirmation | `payments` 6 etats + `payment_entries` + `PspSimulator` |
| Appel audio sans numero | `livekit/` + `call-token` endpoint + `front/src/pages/calls/` |
| Reseaux cloisonnes | `docker-compose.yml` (edge/app/data) + `infra/` |
| WAF ModSecurity CRS | `infra/waf/` + regles d'exclusion documentees |
| Tests Pest/Vitest/Playwright | `api/tests/`, `front/tests/` |
| CI GitHub Actions | `.github/workflows/ci.yml` |
| Contrat + collection Bruno | `api/openapi.yaml` + `bruno/` |
| Livrables docs | `docs/` (modelisation, architecture, adr, securite) |
