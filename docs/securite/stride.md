# Analyse STRIDE — Relais Diaspora

Méthode STRIDE appliquée aux trois flux sensibles du CDC : **chat**, **appel audio**, **paiement**. Pour chaque menace : scénario concret → parade → où c'est implémenté/testé.

Légende colonnes : **Menace** (catégorie STRIDE) · **Scénario** (attaque réaliste) · **Parade** (mitigation) · **Preuve** (où vérifier).

---

## 1. Chat (`/missions/{id}/messages`)

| Menace | Scénario | Parade | Preuve |
|---|---|---|---|
| **S**poofing | Un tiers envoie un message en se faisant passer pour l'intervenant | Sanctum bearer par participant de mission ; Policy vérifie `mission.client_id`/`intervenant_id` ; `auteur_id` forcé côté serveur (jamais depuis le body) | Pest : POST message avec token d'un non-participant → 403 |
| **T**ampering | Modifier/supprimer un message déjà envoyé pour cacher une coordonnée | `messages` sans `updated_at`, pas d'UPDATE/DELETE applicatif ; `contenu` (brut) + `contenu_affiche` (masqué) stockés ensemble | Test Pest : tentative d'édition → 405/403 |
| **R**epudiation | « Je n'ai pas envoyé ce numéro » | Journal immuable + horodatage serveur (`trace_le`) ; l'alerte conserve `extrait` masqué même si le message est purgé | `alerts.extrait` + `created_at` |
| **I**nfo disclosure | Partage de téléphone/email dans le chat pour contourner la plateforme | Détecteur de contacts **avant** insertion : normalisation → règles/dictionnaire → masquage `contenu_affiche` + `flag_contact` + `alerts` ; récidive 3/7 j → restriction | Corpus 60 messages : rappel ≥90 %, précision ≥85 % (`scripts/detect-eval.py`) |
| **D**oS | Flood de messages pour spammer ou coûte que coûte déclencher des alertes | Rate limiting `throttle` sur POST messages ; taille max 2000 caractères | Test 429 |
| **E**oP | Un client devient intervenant pour lire d'autres missions | Policies par rôle **et** par objet (BOLA) : GET messages exige d'être participant de LA mission | Pest : accès mission d'autrui → 403 |

**Limite connue** : le WAF n'inspecte pas le WebSocket — le chat transite par l'API REST (chaque message revalidé) ; Reverb ne sert qu'à notifier « nouveau message » sans contenu.

## 2. Appel audio (`/missions/{id}/call-token` + LiveKit)

| Menace | Scénario | Parade | Preuve |
|---|---|---|---|
| **S**poofing | Obtenir un jeton pour écouter/appeler une mission au hasard | Endpoint vérifie participant + statut mission ; jeton LiveKit **courte durée** limité à la room `mission-{id}` ; nom affiché = pseudonyme | Test : non-participant → 403 |
| **T**ampering | Usurper le nom affiché dans l'appel | Identité injectée par le serveur dans le jeton (claim `name` = pseudonyme), pas par le client | LiveKit token claims |
| **R**epudiation | Nier avoir passé un appel | Les appels ne sont pas enregistrés (choix assumé) ; la timeline `mission_steps` trace les étapes déclarées, pas l'appel | Documenté — limite connue |
| **I**nfo disclosure | Récupérer l'IP/identité réseau des participants | LiveKit en SFU + **TURN** masque les IP ; aucun enregistrement ; pseudonyme seul visible | Config `livekit.yaml` + architecture §10 |
| **D**oS | Saper l'appel ou spammer de rooms | Jetons à durée limitée ; room unique par mission ; LiveKit hors WAF mais jeton = seul sésame | Token TTL court |
| **E**oP | Utiliser un jeton d'une mission pour une autre | Claim `room` figé dans le jeton ; LiveKit refuse la room non correspondante | Test jeton room A → room B refusé |

**Limite connue** : WebRTC ne passe pas par le WAF — la protection est le jeton à durée limitée + l'appartenance à la mission, pas l'inspection de flux.

## 3. Paiement (`/payments` + `/webhooks/psp`)

| Menace | Scénario | Parade | Preuve |
|---|---|---|---|
| **S**poofing | Envoyer un faux webhook « fonds reçus » pour débloquer le séquestre | Signature **HMAC-SHA256** du corps brut + `X-PSP-Timestamp` (skew ≤ 5 min) ; secret partagé API↔PSP jamais exposé | Test webhook sans signature → 401 |
| **T**ampering | Modifier le montant ou l'état du paiement | Montant figé depuis l'offre acceptée ; `payments.statut` = machine à états serveur (transition non prévue → 422) ; `payment_entries` **append-only** (trigger + rôle DB sans UPDATE/DELETE) | Pest : transition invalide → 422 ; UPDATE sur entries → erreur SQL |
| **R**epudiation | Nier avoir confirmé la remise / le versement | Journal `payment_entries` immuable + `code_remise` OTP haché à usage unique + timestamps serveur | Chaque transition = 1 écriture tracée |
| **I**nfo disclosure | Lire le paiement d'une autre mission | Policies : seuls client/intervenant de la mission + admin ; `GET /payments/{id}` → 403 sinon | Pest BOLA |
| **D**oS / rejeu | Rejouer un webhook ou double-cliquer « payer » | `cle_idempotence` UNIQUE : rejeu = même paiement renvoyé, pas de double écriture ; `event_id` webhook dédupliqué | Test : 2× même webhook → 1 écriture |
| **E**oP | Un intervenant se verse le paiement sans livraison | Double confirmation : client saisit `code_remise` (hash vérifié) PUIS intervenant confirme → `cloture` ; litige possible à chaque étape | Machine à états + tests de transition |

## 4. Transverse (rappel CDC)

| Domaine | Parade | Preuve attendue |
|---|---|---|
| Mots de passe | hachés (bcrypt/argon2) | migration + test |
| Jetons | Sanctum révocables | logout → token mort |
| Entrées | Form Requests, pas de HTML brut | validation serveur |
| Fichiers | type/taille, EXIF supprimées, disque privé | test upload |
| Secrets | `.env` ignoré, gitleaks CI | pipeline |
| RGPD/to | `consentement_le`, `deleted_at` anonymisation | dossier sécurité |
| Débit | throttle login/OTP/chat/paiement | tests 429 |

## Synthèse pour le jury

- **3 flux couverts** par STRIDE comme exigé (chat, appel, paiement)
- Chaque parade pointe vers un mécanisme **testable** (Pest, corpus, trigger SQL)
- Les 2 limites assumées et documentées : WAF ne voit ni WS ni WebRTC → compensé par validation serveur + jetons courts
- Le paiement est le flux le plus durci : HMAC + idempotence + append-only + double OTP
