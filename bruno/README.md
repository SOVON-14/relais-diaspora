# Collection Bruno — Relais Diaspora API

Collection alignee sur `api/openapi.yaml` (source de verite). Ouvrir le dossier
`bruno/` dans Bruno (app desktop ou `bru` CLI).

## Setup

1. Lancer l'API : `cd api && php artisan serve` (http://localhost:8000)
2. Base + seeds : `php artisan migrate:fresh --seed`
3. Dans Bruno : choisir l'environnement **local** (`environments/local.bru`)
4. Se connecter via `Auth/03-login.bru` avec un compte de demo, puis copier le
   `token` de la reponse dans `tokenClient` / `tokenIntervenant` / etc.

Comptes de demo (mot de passe : `password`) :

| Role         | Email                                    |
|--------------|------------------------------------------|
| client       | client@relais-diaspora.local             |
| intervenant  | intervenant@relais-diaspora.local        |
| responsable  | responsable@relais-diaspora.local        |
| admin        | admin@relais-diaspora.local              |

## Variables d'environnement

| Variable            | Role                                            |
|---------------------|-------------------------------------------------|
| `baseUrl`           | `http://localhost:8000/api/v1`                  |
| `tokenClient`       | Bearer token du compte client                   |
| `tokenIntervenant`  | Bearer token du compte intervenant valide       |
| `tokenResponsable`  | Bearer token responsable/admin                  |
| `tokenAdmin`        | Bearer token admin                              |
| `requestId` …       | IDs captures automatiquement par les scripts    |
| `pspSecret`         | `PSP_SECRET` du `.env` Laravel (webhook)        |

## Scenarios clefs (dans l'ordre)

1. `Auth/03-login` → recuperer les tokens
2. `Requests/02-create` → cree une demande, capture `requestId`
3. `Requests/06-create-offer` (token intervenant) → capture `offerId`
4. `Offers/01-accept` (token client) → capture `missionId`
5. `Missions/04-remise` puis `Payments/03-confirm-reception` (code a 6 chiffres)
6. `Payments/06-webhook-psp` → simule `fonds_reçus` (signature HMAC auto)
7. `Missions/06-message-send` avec un numero de telephone → test du detecteur

## Notes

- Le webhook PSP est **public** : pas de Bearer, la signature HMAC fait foi.
  Le script pre-request recalcule `pspTimestamp`/`pspSignature` a chaque appel.
- Upload photo : ajouter une ligne `photo: @chemin/photo.jpg` dans le body
  multipart de `Missions/03-step-depart`.
