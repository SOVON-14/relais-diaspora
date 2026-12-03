# ADR-03 : `requests.details` en JSONB plutôt que 4 tables filles

**Statut** : acceptée · **Date** : J1

## Contexte

Le CDC impose « un seul moteur de demandes avec quatre types ; seuls quelques
champs changent ». Faut-il 4 tables `request_course`, `request_service`,
`request_maison`, `request_construction` ou un champ variable ?

## Options

- **JSONB `details`** validé par Form Request selon `type`.
- 4 tables filles en 1-1 avec `requests` (1FN « pure »).

## Décision

**JSONB**. Le CDC impose explicitement le moteur unique. Les champs servant à
filtrer/rechercher/relationner restent des **colonnes** (`type`, `lieu`,
`quartier_id`, `budget_plafond`) ; `details` ne contient que le spécifique
(articles, jalons, adresse maison…). Validation stricte par type côté API —
une demande `construction` ne peut pas envoyer `articles`.

## Conséquences

- **+** Une seule table, un seul endpoint, une seule Policy.
- **+** Ajouter un type = ajouter un schéma de validation, pas une migration.
- **−** Pas de contrainte SQL sur les clés jsonb → la validation serveur est
  la seule barrière (testée).
- **Plan B documenté** : si le formateur exige des cardinalités par type,
  basculer sur 4 tables filles — migration triviale car `details` est isolé.
