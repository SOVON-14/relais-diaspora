# Relais Diaspora — Structure du dépôt GitHub

Monorepo : API Laravel + PWA React + infrastructure Docker + documentation.
Convention : `api/` = backend PHP, `front/` = PWA React, `docs/` = conception,
`infra/` = Docker/WAF, `bruno/` = collection API, `.github/` = CI.

```
relais-diaspora/
│
├── README.md                        # lancement en 1 commande + comptes démo
├── LICENSE
├── .gitignore                       # .env, vendor/, node_modules/, storage/, dist/
├── .env.example                     # toutes les variables, jamais de secret
├── docker-compose.yml               # 3 réseaux : edge / app / data
├── Makefile                         # raccourcis (up, down, test, seed)
│
├── api/                             # ── BACKEND : Laravel 13 / PHP 8.4 ──
│   ├── Dockerfile                   # PHP-FPM, user non root
│   ├── composer.json                # sanctum, reverb, telescope? non — pest, pint, larastan
│   ├── artisan
│   ├── phpunit.xml / Pest.php
│   ├── routes/
│   │   ├── api.php                  # /api/v1 : auth, requests, offers, missions, payments, webhooks
│   │   └── channels.php             # Reverb : autorisation channels privés
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/Api/V1/  # Auth, Request, Offer, Mission, Message, Payment, Webhook
│   │   │   ├── Requests/            # Form Requests (validation par type de demande)
│   │   │   ├── Resources/           # API Resources : JAMAIS email/tel exposé
│   │   │   └── Middleware/          # throttle, security headers, DetectContact?
│   │   ├── Models/                  # User, Request, Offer, Mission, MissionStep,
│   │   │                            # Message, Alert, Payment, PaymentEntry, Review, Otp, UserDocument
│   │   ├── Policies/                # droits par rôle ET par objet (BOLA)
│   │   ├── Services/                # logique métier en couches :
│   │   │   ├── Demandes/            #   CreateRequest, AcceptOffer (transaction)
│   │   │   ├── Paiement/            #   PaymentStateMachine, PspSimulator, WebhookHandler
│   │   │   ├── Moderation/          #   ContactDetector (normaliser→règles→score→décision)
│   │   │   ├── Messagerie/          #   MessageService (filtre avant diffusion)
│   │   │   └── Livekit/             #   CallTokenService
│   │   ├── StateMachines/           # MissionStatus, PaymentStatus (transitions contrôlées)
│   │   ├── Jobs/                    # webhook relances, notifications, OTP
│   │   ├── Listeners/ + Events/     # MissionAccepted, PaymentStateChanged, ContactDetected
│   │   └── Providers/
│   ├── database/
│   │   ├── migrations/              # 15 tables métier + Sanctum + jobs
│   │   ├── seeders/                 # comptes démo : client, intervenant, responsable, admin
│   │   └── factories/
│   ├── storage/app/private/         # photos, reçus, pièces (disque privé)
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
│   │   ├── api/                     # client fetch typé (openapi → types)
│   │   ├── hooks/                   # useRequests, useMission, useMessages, usePayment
│   │   ├── pages/
│   │   │   ├── auth/                # Login, Register (+ OTP simulé)
│   │   │   ├── demands/             # liste, création (4 types), détail
│   │   │   ├── missions/            # suivi, frise étapes, preuves
│   │   │   ├── chat/                # conversation + avertissements contacts
│   │   │   ├── calls/               # écran appel LiveKit
│   │   │   ├── payments/            # payer, confirmer, litige
│   │   │   └── admin/               # back-office : comptes, alertes, litiges
│   │   ├── components/              # ui/, DemandCard, StepTimeline, AlertBadge…
│   │   ├── lib/                     # echo.ts, pwa.ts, formatFCFA
│   │   └── types/                   # types générés depuis openapi.yaml
│   ├── tests/
│   │   ├── unit/                    # Vitest : composants, formatage
│   │   └── e2e/                     # Playwright : parcours course, message bloqué
│   └── .env.example                 # VITE_API_URL
│
├── infra/                           # ── RÉSEAU & PARE-FEU ──
│   ├── nginx/
│   │   ├── default.conf             # sert PWA + proxy /api, /websocket
│   │   └── security-headers.conf
│   ├── waf/
│   │   ├── Dockerfile               # owasp/modsecurity-crs:4.25-lts-nginx
│   │   ├── modsecurity-crs/         # règles CRS, exclusions ciblées documentées
│   │   └── paranoia-exclusions.conf # SQLi/XSS tolérés (JSON, wysiwyg) justifiés
│   └── livekit/
│       └── livekit.yaml             # config SFU dev (clef dev, TURN)
│
├── bruno/                           # ── COLLECTION API (L3) ──
│   ├── bruno.json
│   ├── Auth/                        # register, login, OTP
│   ├── Requests/                    # CRUD + 4 types
│   ├── Offers/
│   ├── Missions/                    # steps, messages, call-token
│   ├── Payments/                    # pay, confirm, webhook simulé
│   └── Admin/                       # validation, alertes, litiges
│
├── docs/                            # ── CONCEPTION & ARCHITECTURE ──
│   ├── modélisation/                # MCD/MLD : contenu.md, Processus-MCD-MLD.docx,
│   │   │                            #   Relais-Diaspora-MCD-MLD.{docx,pdf},
│   │   │                            #   drawio/ (MCD.drawio, MLD.drawio, Comportements.drawio)
│   ├── dictionnaire-donnees.md      # tables + colonnes (source de vérité données)
│   ├── architecture/                # architecture-systeme.md, architecture-final-corrige.md,
│   │   │                            #   Architecture_finale_Relais_Diaspora_structuree.docx (officiel),
│   │   │                            #   diagrams/, generate_architecture.py
│   ├── adr/                         # 0001-monolithe.md … 0007-psp-simule.md
│   ├── securite/                    # checklist CDC prouvée, STRIDE, corpus résultats
│   ├── conception/                  # personas, user stories, cas d'utilisation
│   └── exploitation/                # guide utilisateur 1 page, procédure retour arrière
│
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                   # lint (pint/eslint/larastan) → tests (pest/vitest)
│   │   │                            # → build images → trivy → playwright → lighthouse
│   │   └── security.yml             # gitleaks à chaque push
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── CODEOWNERS                   # relecture croisée obligatoire
│
├── scripts/
│   ├── dev-up.sh / dev-down.sh      # docker compose + migrate + seed
│   ├── demo-reset.sh                # remet les comptes démo à zéro
│   └── detect-eval.py               # calcule rappel/précision sur le corpus (60 msgs)
│
└── tests/                           # tests transverses
    └── security/                    # preuves WAF (SQLi/XSS → 403), pas de contact exposé
```

## Règles d'organisation

1. **Une PR = une feature**, relue par l'autre membre (obligatoire avant merge).
2. **Jamais de secret** dans Git : `.env` ignoré, `gitleaks` bloque la CI.
3. **Le contrat OpenAPI est la source de vérité** : `api/openapi.yaml` modifié → `front/src/types` régénéré → collection Bruno à jour.
4. **Branches** : `main` protégée, `feat/Jx-module` par journée/chantier.
5. **Pas de code mort** : ce qui n'est pas branché n'entre pas (modules S/C en fin de sprint seulement).

## Correspondance CDC → structure

| Exigence CDC | Où elle vit |
|---|---|
| API Laravel documentée | `api/` + `api/openapi.yaml` |
| PWA React installable/offline | `front/` (vite-plugin-pwa, offline.html) |
| 4 types de demandes | `requests.type` + `details` jsonb + Form Requests |
| Détection contacts 90/85 | `api/app/Services/Moderation/` + `api/tests/Corpus/` + `scripts/detect-eval.py` |
| Paiement double confirmation | `payments` 6 états + `payment_entries` + `PspSimulator` |
| Appel audio sans numéro | `livekit/` + `call-token` endpoint + `front/src/pages/calls/` |
| Réseaux cloisonnés | `docker-compose.yml` (edge/app/data) + `infra/` |
| WAF ModSecurity CRS | `infra/waf/` + règles d'exclusion documentées |
| Tests Pest/Vitest/Playwright | `api/tests/`, `front/tests/` |
| CI GitHub Actions | `.github/workflows/ci.yml` |
| Contrat + collection Bruno | `api/openapi.yaml` + `bruno/` |
| Livrables docs | `docs/` (modélisation, architecture, adr, sécurité) |
