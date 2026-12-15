# Relais Diaspora — Frontend

PWA React + TypeScript + Vite pour la plateforme de mise en relation
diaspora Togo ↔ France. Consomme l'API Laravel (`api/`) via Sanctum
(tokens Bearer).

## Stack

- **React 19 + TypeScript + Vite 8**
- **Tailwind CSS 4** — tokens : vert `#07513F`, beige `#F7F0E8`, doré `#C9A24B`, DM Sans
- **react-router-dom** — routes par parcours
- **vite-plugin-pwa** — manifeste, icônes maskable, service worker (`npm run build`)
- Aucun framework UI externe : composants maison

## Installation

```bash
cd front
npm install
cp .env.example .env   # puis ajuster VITE_API_URL
npm run dev            # http://localhost:5173
```

Variables (`.env`, non commité) :

```
VITE_API_URL=http://localhost:8080/api/v1   # Docker/nginx
VITE_REVERB_KEY=...                          # temps réel (chat/mission)
VITE_REVERB_HOST=localhost
VITE_REVERB_PORT=8080
```

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de dev (HMR) |
| `npm run build` | `tsc -b` + build prod + SW PWA |
| `npm run preview` | sert `dist/` (port 4173) |
| `npm run lint` | ESLint (react-hooks, react-refresh) |

## Architecture

```
src/
├── api/            # couche HTTP — 1 module par domaine
│   ├── client.ts   # requete() : Bearer token, ErreurApi, FormData
│   ├── auth.ts     # login / register / me / logout / OTP
│   ├── locations.ts# cascade pays → villes → quartiers
│   ├── demandes.ts # /requests
│   ├── offres.ts   # proposer / accepter / retirer
│   ├── missions.ts # missions, étapes (photo), remise, avis, call-token
│   ├── messages.ts # chat paginé
│   ├── paiements.ts# séquestre, code remise, versement, litige
│   ├── admin.ts    # back-office
│   └── documents.ts# pièces justificatives
├── components/     # Layout (nav + guard), ui/Badge
├── hooks/          # useUtilisateur (auth guard)
├── lib/format.ts   # fmtMontant, tempsRelatif
└── pages/          # auth, Accueil, demands, missions, chat, payments, profil
```

## Routes

| Route | Écran |
|---|---|
| `/connexion` `/inscription` `/verification-otp` | Auth (hors layout) |
| `/` | Dashboard : demandes + missions actives |
| `/demandes/nouvelle` `/demandes/:id` | Création 4 types + détail/offres |
| `/missions` `/missions/:id` | Liste + frise étapes, code remise, avis |
| `/missions/:id/chat` `/missions/:id/paiement` `/missions/:id/appel` | Conversation (Reverb) + paiement + appel LiveKit |
| `/profil` | Identité, documents (intervenant), logout |
| `/admin` `/admin/comptes` `/admin/alertes` `/admin/litiges` | Back-office (rôles responsable/admin) |

## Règles métier côté front

- Offres réservées aux **intervenants validés** (`statut === 'valide'`)
- "Confirmer la remise" affiché uniquement si paiement `sequestre`
- Étapes : types `depart|etape|preuve|compte_rendu|litige` + `position` auto
- Chat : `contenu_affiche` affiché, bulles `flag_contact` masquées `***`
- Uploads photo via `FormData` (EXIF supprimés côté serveur)

## État / limites

- ✅ Parcours client + intervenant complet (demandes → offres → mission → paiement → avis)
- ✅ Back-office admin (comptes, alertes, litiges, métriques)
- ✅ Chat temps réel Reverb (`VITE_REVERB_*`) + polling de secours
- ✅ Appel audio LiveKit (`livekit-client`, salon `mission-{id}`)
- ✅ PWA installable (build prod)
- ✅ Tests smoke Playwright (`npm run test:e2e`)
- ⏳ Alignement final sur les écrans **Figma**
