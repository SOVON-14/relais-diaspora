# ADR-04 : Détection de contacts par règles + dictionnaire

**Statut** : acceptée · **Date** : J1 · **Décideurs** : binôme

## Contexte

Le CDC impose un détecteur de coordonnées (téléphone, email, réseaux sociaux)
dans les messages, avec un **corpus de 60 messages** et des seuils :
**rappel ≥ 90 %, précision ≥ 85 %**. Le classifieur Python est un **bonus**,
pas une exigence.

## Options

| Option | Pour | Contre |
|---|---|---|
| **a) Règles + dictionnaire (PHP)** | Déterministe, testable unitairement, zéro dépendance, seuils atteignables sur corpus ciblé | Less good sur les formulations très inventives |
| b) Classifieur Python (ML) | Plus robuste sur corpus large | Bonus seulement ; ajoute un service, un modèle à entraîner, non exigé |
| c) Service externe (API tierce) | Rapide à intégrer | Coût, latence, dépendance, envoi de données personnelles — rédhibitoire ici |

## Décision

**Option (a)** : pipeline `normalisation → règles → score → décision → journal`
en PHP dans `api/app/Services/Messagerie/ContactDetector`. Normalisation
(minuscules, suppression accents/espaces) puis détection par motifs :
regex téléphones (formats internationaux + formats locaux), emails,
identifiants réseaux sociaux (WhatsApp, Telegram, Facebook…), demandes
explicites (« donne-moi ton numéro »).

## Conséquences

- **+** Chaque détection est explicable (score + règle déclenchée) — argument
  jury pour la modération.
- **+** Le corpus JSON (`api/tests/Corpus/detection-corpus.json`, 60 messages)
  + `scripts/detect-eval.py` prouvent les seuils en CI.
- **+** Python reste possible en bonus (même interface `ContactDetector`).
- **−** Les contournements très créatifs peuvent passer — d'où la récidive
  (3 alertes/7 j → restriction humaine) en filet de sécurité.
- **Impact** : `messages.contenu_affiche` masqué + `flag_contact` + `alerts`.
