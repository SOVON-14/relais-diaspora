# ADR-01 : Monolithe modulaire Laravel

**Statut** : acceptée · **Date** : J1

## Contexte

Le projet doit livrer une API + PWA en 8 jours à deux. Faut-il découper en
microservices ?

## Options

- **Monolithe modulaire** : une app Laravel, modules = dossiers
  (`Services/Demandes`, `Services/Messagerie`, `Services/Paiement`…),
  tables partagées, transactions simples.
- Microservices : API séparées par domaine.

## Décision

**Monolithe modulaire**. Le CDC parle d'« API-first », pas de microservices.
Les frontières sont tenues par la structure (`Actions/`, `Services/`,
`StateMachines/`) et les Policies, pas par le réseau — une migration vers des
services reste possible plus tard sans réécrire le métier.

## Conséquences

- **+** Transactions ACID simples (acceptation d'offre = 1 transaction).
- **+** Un seul déploiement, un seul pipeline CI.
- **−** Discipline requise pour ne pas créer un « gros fichier » — les modules
  et les tests de boundaries compensent.
