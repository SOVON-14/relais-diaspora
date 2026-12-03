# ADR-07 : Paiement simulé par PSP interne

**Statut** : acceptée · **Date** : J1 · **Décideurs** : binôme

## Contexte

Le CDC exige un paiement « séquestré » avec machine à états, webhooks signés et
journal immuable — **sans argent réel**. Il faut un prestataire de paiement
(PSP) qui émet des notifications signées pour tester le parcours complet.

## Options

| Option | Pour | Contre |
|---|---|---|
| **a) PSP simulé maison** (`psp-simulator` en conteneur) | Conforme au CDC ; webhook HMAC, échec/rejeu/retard testables en CI ; zéro dépendance externe | Ne prouve pas l'intégration d'un vrai PSP |
| b) Sandbox d'un vrai PSP (Stripe, Flutterwave…) | Intégration réaliste | Clé API externe, sandbox parfois indisponible, hors CDC (« simulateur à nous ») |
| c) Pas de webhook, tout côté API | Simple | Ne prouve pas la détection d'un webhook forgé — exigence sécurité du CDC |

## Décision

**Option (a)** : service `psp-simulator` en conteneur Docker, interface identique
à un vrai PSP (initiation → webhook signé HMAC-SHA256 → accusé). L'API consomme
le webhook comme si c'était externe : `POST /api/v1/webhooks/psp` vérifie la
signature, le timestamp (anti-rejeu ≤ 5 min) et l'`event_id` (déduplication).

## Conséquences

- **+** Le parcours paiement est 100 % testable en CI et en démo, sans argent.
- **+** L'interface `PspSimulator` est générique : brancher un vrai PSP plus tard
  = changer le provider, pas le code métier.
- **−** Le jury doit comprendre qu'il s'agit d'une simulation — assumé et
  affiché comme tel dans l'UI (« paiement simulé »).
- **Impact modèle** : `payments` + `payment_entries` (append-only) +
  `code_remise` OTP — voir MLD §3.
