# ADR-02 : Authentification par Laravel Sanctum

**Statut** : acceptée · **Date** : J1

## Contexte

Il faut des jetons pour la PWA (SPA) et une future app mobile, révocables,
sans OAuth complet.

## Options

- **Sanctum** (fourni par Laravel) : jetons personnels + cookies de session SPA.
- JWT custom : plus de contrôle, mais à maintenir.
- OAuth2 complet : surdimensionné pour le projet.

## Décision

**Sanctum**. `personal_access_tokens` pour les jetons API (login → token,
logout → révocation). Le cookie de session Sanctum couvre la SPA same-origin
derrière Nginx. Les Policies Laravel gèrent ensuite rôle **et** propriété
(BOLA) — testé par Pest.

## Conséquences

- **+** Zéro code d'auth à écrire, éprouvé, révocable.
- **+** Un seul mécanisme pour web et mobile.
- **−** Dépendance au framework — assumée (on est déjà sur Laravel).
