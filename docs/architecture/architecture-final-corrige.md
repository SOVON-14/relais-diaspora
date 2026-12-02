# RELAIS DIASPORA — Architecture système

**Monorepo • Monolithe modulaire • API-first • PWA**

Document éditable — destiné à guider l'implémentation, l'intégration et la livraison. Version 1.1 — harmonisée avec le MCD/MLD (`docs/modélisation/contenu.md`), qui fait foi pour le schéma des tables.

---

## 1. Objet et principes directeurs

Ce document présente l'architecture système pour Relais Diaspora. Elle reprend la structure monorepo et intègre les ajustements nécessaires pour clarifier les responsabilités, sécuriser les échanges et rendre le développement réalisable par deux développeurs en huit jours.

### 1.1 Décision d'architecture

Relais Diaspora est construit sous la forme d'un **monolithe modulaire Laravel** exposant une API versionnée, consommée par une PWA React. Il ne faut pas transformer le projet en microservices : les modules métier restent dans une seule application backend et partagent une base PostgreSQL.

### 1.2 Principes à respecter

- **Monorepo** : un dépôt GitHub unique pour l'API, la PWA, l'infrastructure, les tests et la documentation.
- **API-first** : le contrat `api/openapi.yaml` est la référence commune du frontend, du backend et de la collection Bruno.
- **Monolithe modulaire** : responsabilités métier séparées sans multiplier les services déployables.
- **Sécurité par défaut** : permissions par rôle et par ressource, stockage privé, secrets hors Git et réseaux internes.
- **Livraison incrémentale** : chaque journée doit produire un incrément intégré et testable.
- **Pragmatisme** : les fonctionnalités obligatoires passent avant les options et les bonus.

---

## 2. Vue d'ensemble de l'architecture

```
Utilisateurs (navigateur / PWA)
          |
          | HTTPS / WSS
          v
WAF ModSecurity + OWASP CRS
          |
          v
Nginx (PWA statique + proxy /api + proxy WebSocket)
          |
          +--------------------------+
          |                          |
          v                          v
PWA React                     API Laravel 13
                              Monolithe modulaire
                                   |
                    +--------------+--------------+
                    |              |              |
                    v              v              v
                PostgreSQL       Redis       Stockage privé
                               cache/queue    fichiers/photos
                                   |
                              Worker Laravel

Appels audio : navigateur <---- WebRTC / TURN ----> LiveKit
(chemin média distinct du proxy HTTP/WAF)
```

LiveKit est un composant séparé pour les flux audio WebRTC. Les échanges de signalisation et les médias ne doivent pas être traités comme de simples requêtes HTTP traversant le WAF : le endpoint `/api/v1/missions/{id}/call-token` délivre un jeton LiveKit de courte durée aux seuls participants de la mission.

---

## 3. Structure finale du dépôt GitHub

La structure ci-dessous constitue l'arborescence de référence. Les dossiers peuvent être créés progressivement selon le planning, mais les conventions de nommage doivent rester stables.

```
relais-diaspora/
├── README.md
├── LICENSE
├── .gitignore
├── .env.example
├── docker-compose.yml
├── Makefile
│
├── api/                              # Backend Laravel 13 / PHP 8.4
│   ├── Dockerfile
│   ├── composer.json
│   ├── composer.lock
│   ├── artisan
│   ├── phpunit.xml
│   ├── Pest.php
│   ├── .env.example
│   ├── openapi.yaml                  # Contrat API de référence
│   ├── routes/
│   │   ├── api.php                   # Routes /api/v1
│   │   ├── channels.php              # Autorisation des canaux privés
│   │   └── web.php
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/Api/V1/
│   │   │   ├── Requests/
│   │   │   ├── Resources/
│   │   │   └── Middleware/
│   │   ├── Models/
│   │   ├── Policies/
│   │   ├── Actions/
│   │   │   ├── Demandes/
│   │   │   ├── Missions/
│   │   │   ├── Paiement/
│   │   │   └── Utilisateurs/
│   │   ├── Services/
│   │   │   ├── Moderation/
│   │   │   ├── Messagerie/
│   │   │   ├── Paiement/
│   │   │   └── Livekit/
│   │   ├── StateMachines/
│   │   ├── Enums/
│   │   ├── Events/
│   │   ├── Listeners/
│   │   ├── Jobs/
│   │   └── Providers/
│   ├── database/
│   │   ├── migrations/
│   │   ├── seeders/
│   │   └── factories/
│   ├── storage/app/private/
│   └── tests/
│       ├── Feature/
│       ├── Unit/
│       └── Corpus/
│           └── detection-corpus.json
│
├── front/                            # PWA React / TypeScript / Vite
│   ├── Dockerfile
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.ts
│   ├── index.html
│   ├── .env.example
│   ├── public/
│   │   ├── manifest.webmanifest
│   │   ├── icons/
│   │   └── offline.html
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── api/
│   │   ├── hooks/
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   ├── demands/
│   │   │   ├── missions/
│   │   │   ├── chat/
│   │   │   ├── calls/
│   │   │   ├── payments/
│   │   │   └── admin/
│   │   ├── components/
│   │   ├── lib/
│   │   └── types/                    # Types générés depuis OpenAPI
│   └── tests/
│       ├── unit/
│       └── e2e/
│
├── infra/
│   ├── nginx/
│   │   ├── default.conf
│   │   └── security-headers.conf
│   ├── waf/
│   │   ├── Dockerfile
│   │   ├── modsecurity-crs/
│   │   └── exclusions.conf
│   └── livekit/
│       └── livekit.yaml
│
├── bruno/
│   ├── bruno.json
│   ├── Auth/
│   ├── Requests/
│   ├── Offers/
│   ├── Missions/
│   ├── Payments/
│   └── Admin/
│
├── docs/
│   ├── modélisation/
│   │   ├── contenu.md                # MCD + MLD : référence du schéma
│   │   ├── Processus-MCD-MLD.docx
│   │   ├── dictionnaire-donnees.md
│   │   ├── diagrams/
│   │   └── sources/
│   ├── architecture/
│   │   ├── architecture-systeme.md
│   │   ├── architecture-final-corrige.md
│   │   ├── Architecture_finale_Relais_Diaspora_structuree.docx (document officiel)
│   │   └── diagrams/
│   ├── adr/
│   ├── securite/
│   ├── conception/
│   └── exploitation/
│
├── .github/
│   ├── workflows/
│   │   ├── ci.yml
│   │   └── security.yml
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── CODEOWNERS
│
├── scripts/
│   ├── dev-up.sh
│   ├── dev-down.sh
│   ├── demo-reset.sh
│   └── detect-eval.py
│
└── tests/
    └── security/
```

---

## 4. Responsabilités des composants

| Composant | Responsabilité principale | Règles |
|---|---|---|
| `api/` | Authentification, règles métier, API, autorisations et persistance. | Aucune logique métier importante dans les contrôleurs. |
| `front/` | Parcours utilisateurs, interfaces, formulaires, PWA et appels API. | Ne jamais considérer les contrôles frontend comme une sécurité suffisante. |
| PostgreSQL | Stockage relationnel des données métier. | Contraintes, transactions et migrations versionnées. |
| Redis | Cache, files de travaux et support temps réel si nécessaire. | Ne pas y stocker de secrets ou données métier durables. |
| Nginx | Servir la PWA et router API/WebSocket vers les services internes. | Pas d'exposition directe de Laravel. |
| WAF | Inspection HTTP/HTTPS avec ModSecurity et OWASP CRS. | Exclusions ciblées, documentées et testées. |
| LiveKit | Transport des appels audio WebRTC. | Jetons courts générés côté serveur et droits vérifiés. |
| Bruno | Scénarios reproductibles de test des endpoints. | Collection alignée sur OpenAPI. |
| GitHub Actions | Lint, tests, contrôles de sécurité et builds. | Une PR ne fusionne pas si les contrôles obligatoires échouent. |

---

## 5. Organisation interne du backend Laravel

Règle de simplicité : créer une Action ou un Service lorsqu'il existe une responsabilité réelle. Éviter les classes vides, les abstractions prématurées et les couches qui ne font que transmettre les appels.

| Couche | Emplacement | Rôle |
|---|---|---|
| Entrée HTTP | `Http/Controllers` | Recevoir la requête, appeler le cas d'utilisation et retourner la réponse. |
| Validation | `Http/Requests` | Valider les données entrantes selon les règles et le type de demande. |
| Cas d'utilisation | `Actions/` | Orchestrer une opération métier précise, par exemple accepter une offre. |
| Logique réutilisable | `Services/` | Modération, messagerie, paiement, intégration LiveKit. |
| Persistance | `Models/` | Représenter les entités et leurs relations. |
| Autorisation | `Policies/` | Contrôler les droits selon le rôle et la ressource ciblée. |
| Transitions | `StateMachines/` | Autoriser uniquement les changements d'état prévus. |
| Asynchrone | `Jobs/`, `Events/`, `Listeners/` | Notifications, relances et traitements différés. |

**Tables métier (référence MLD)** : `users`, `user_documents`, `otps`, `requests`, `offers`, `missions`, `mission_steps`, `messages`, `alerts`, `payments`, `payment_entries`, `reviews`. Le détail des colonnes, types et contraintes est dans `docs/modélisation/contenu.md` §3.

---

## 6. Modèle des demandes à quatre types

Le projet conserve un **moteur unique de demandes**. Les quatre types ne deviennent pas quatre modules ou quatre tables métier indépendantes. Les champs communs restent dans la table `requests` ; les informations spécifiques sont placées dans un champ JSONB `details`, validé côté serveur par type.

```
requests
├── id
├── client_id              # FK → users
├── type                   # course | service | maison | construction
├── titre
├── description
├── lieu
├── budget_plafond         # entier FCFA, NULL pour maison
├── delai_souhaite
├── statut                 # brouillon|publiee|attribuee|en_cours|cloturee|annulee
├── details                # JSONB : champs propres au type
├── created_at
└── updated_at
```

Clés JSONB attendues dans `details` (validées par Form Request selon `type`) :

| Type | Clés |
|---|---|
| `course` | `articles[] {nom, quantite}`, `recu_achat` bool |
| `service` | `categorie` (menage/bricolage/informatique/autre), `rendez_vous_le`, `adresse_intervention` |
| `maison` | `periode_debut`, `periode_fin`, `frequence_visite`, `adresse` (masquée tant que non attribuée) |
| `construction` | `chantier`, `devis_requis` bool, `budget_prevu` |

Les règles de validation doivent être strictes : une demande de construction ne doit pas accepter les propriétés réservées à une course. Les champs utilisés pour rechercher, filtrer, trier ou établir des relations doivent rester des colonnes structurées plutôt que d'être enfouis dans JSONB.

---

## 7. Modération et détection des coordonnées

```
Services/Moderation/
├── ContactDetector.php
├── TextNormalizer.php
├── ContactRules.php
├── ModerationScorer.php
├── ModerationDecision.php
└── ModerationLogger.php
```

Pipeline recommandé : **réception → normalisation → règles → score → décision → journalisation**.

- La modération est centralisée côté backend et exécutée **avant la diffusion** du contenu.
- Les contenus concernés : messages du chat, descriptions de demandes, commentaires d'étapes, avis, messages d'offres.
- Décisions : `autoriser`, `masquer` (`contenu_affiche` caviardé + `flag_contact=true`), `alerter` (contact de responsable, contournement, récidive → `alerts`).
- Récidive : 3 détections en 7 jours (paramétrable) → restriction décidée par un humain.
- Tester les faux positifs : prix, quantités, dates, références et numéros de commande doivent passer.
- Corpus : `api/tests/Corpus/detection-corpus.json` — 60 messages (30 à bloquer, 30 légitimes). Objectifs : **rappel ≥ 90 %, précision ≥ 85 %**, mesurés par `scripts/detect-eval.py`.

---

## 8. Paiement : états, contrôles et traçabilité

Le paiement est **simulé** pour la réalisation du projet. Le backend reste l'autorité sur l'état du paiement ; le frontend ne peut pas déclarer lui-même une transaction comme réussie ou clôturée.

### 8.1 Machine à états

| État | Signification |
|---|---|
| `initie` | Le client lance le paiement (`POST /payments`, `cle_idempotence` unique). |
| `attente_fonds` | Le simulateur PSP attend ou traite la confirmation de paiement. |
| `sequestre` | Les fonds simulés sont bloqués ; la mission démarre. |
| `versement_envoye` | Le client a validé la remise (code OTP de remise vérifié, `preuve_remise`). |
| `attente_confirmation` | L'intervenant vérifie la réception de son paiement. |
| `cloture` | Réception confirmée, reçu généré ; un avis devient possible. |
| `litige` | Contestation depuis `sequestre`, ou non-reçu / délai 72 h dépassé depuis `attente_confirmation`. Un responsable verse ou rembourse ; la décision est tracée (`alerts.decision` + `payment_entries`). |

Toute transition non prévue est refusée côté serveur (HTTP 422). Le `montant` est figé au moment du paiement (= prix de l'offre acceptée).

### 8.2 Contrôles

- Transitions contrôlées par `PaymentStateMachine`.
- Webhooks authentifiés par **signature HMAC** + horodatage vérifié ; endpoint `POST /api/v1/webhooks/psp`.
- Événements entrants traités de manière **idempotente** (`cle_idempotence` unique) : un double clic ou un webhook rejoué ne produit qu'un seul effet.
- Écritures historisées dans `payment_entries` : **append-only** — pas d'`updated_at`, trigger `BEFORE UPDATE OR DELETE → RAISE`, rôle DB sans droits d'écriture.
- Le litige est un parcours distinct avec décision du responsable ; il ne doit pas provoquer une clôture automatique.
- Les confirmations par OTP restent simulées et doivent être clairement présentées comme telles.
- Le code de remise (`missions.code_remise_hash`, OTP haché à usage unique) valide la livraison avant `versement_envoye`.

---

## 9. Stockage privé et sécurité des fichiers

- Les photos de mission, reçus et pièces (`user_documents`) sont conservés sur un **disque privé** ou un volume Docker non exposé (`storage/app/private`).
- Aucun accès HTTP direct au répertoire `storage/app/private`.
- Le téléchargement passe par une route backend qui vérifie l'identité et les autorisations sur la ressource.
- Valider le type MIME réel, la taille et les extensions autorisées.
- Retirer les métadonnées EXIF des images ; l'horodatage faisant foi est celui du serveur (`trace_le`), jamais celui de l'appareil.
- Ne jamais inclure de secrets, clés privées ou mots de passe dans Git, les images Docker ou les fichiers de configuration versionnés.

---

## 10. Réseaux Docker et exposition des ports

Les trois réseaux `edge`, `app` et `data` doivent être définis dans `docker-compose.yml`. Le cloisonnement doit être vérifié par la configuration effective des services, et non uniquement par les noms des réseaux.

- Ne publier aucun port PostgreSQL ou Redis vers Internet ou l'hôte en environnement de démonstration, sauf besoin local explicitement contrôlé. Le réseau `data` est `internal: true`.
- L'API Laravel ne doit pas être directement exposée à Internet.
- Nginx relaie les routes `/api` et les WebSockets vers les services internes.
- LiveKit nécessite les ports et protocoles média appropriés ; ne pas faire passer les flux audio WebRTC par le WAF HTTP. En local, LiveKit tourne en conteneur en mode développement ; en ligne, HTTPS est obligatoire (micro + installation PWA).
- Le WAF n'inspecte ni le WebSocket ni le WebRTC : le chat transite par l'API REST et chaque message est revalidé côté serveur — le WAF ne remplace jamais la validation métier.
- Documenter les dépendances réseau exactes et tester qu'un conteneur non autorisé ne peut pas joindre PostgreSQL ou Redis.

---

## 11. Stratégie PWA et mode hors connexion

- La PWA doit fournir une page hors connexion explicite (`offline.html`) et un comportement compréhensible lorsque le réseau est indisponible.
- Les actions sensibles (paiement, confirmation, dépôt de preuve) doivent attendre une connexion et une validation serveur.
- Les missions autorisées sont consultables hors ligne, limitées aux données minimales déjà autorisées (IndexedDB).

| Type de contenu | Comportement hors connexion recommandé |
|---|---|
| Pages publiques et ressources statiques | Mise en cache possible. |
| Missions autorisées | Consultation hors ligne limitée aux données minimales et déjà autorisées. |
| Messages privés | Pas de mise en cache persistante par défaut. |
| Paiements et opérations financières | Aucune opération hors ligne ; synchronisation/validation en ligne requise. |
| Jetons d'authentification | Ne pas placer dans le cache Workbox ou le cache HTTP. |
| Documents confidentiels | Pas de cache public ; téléchargement protégé et contrôlé. |

---

## 12. Contrat API, génération des types et Bruno

- `api/openapi.yaml` est la source de vérité des endpoints, paramètres, schémas, réponses et erreurs.
- Après toute modification du contrat, régénérer les types TypeScript dans `front/src/types`.
- Mettre à jour la collection Bruno et les exemples de requêtes concernés.
- Versionner l'API sous `/api/v1`.
- Utiliser des réponses cohérentes et ne jamais exposer les e-mails ou numéros de téléphone dans les API Resources — un test automatisé le prouve.
- Documenter les erreurs de validation, d'autorisation, de conflit et de limitation de débit.

---

## 13. Tests et intégration continue

Pipeline conseillé : contrôles de formatage et lint → analyse statique → tests unitaires et fonctionnels → build frontend/backend → contrôles de sécurité → tests E2E lorsque l'environnement CI le permet.

| Niveau | Outil | Contrôles prioritaires |
|---|---|---|
| Backend | Pest | Authentification, permissions, demandes, offres, missions, paiement, webhooks, modération. |
| Frontend | Vitest | Composants, hooks, validation et formatage. |
| Parcours utilisateur | Playwright | Parcours de demande, offre, mission et message bloqué. |
| API manuelle/reproductible | Bruno | Scénarios API documentés et réutilisables. |
| Qualité code | Pint, ESLint, Larastan | Formatage, lint et analyse statique. |
| Sécurité | Gitleaks, Trivy, tests WAF | Secrets, images vulnérables et comportements de filtrage. |
| Performance/accessibilité | Lighthouse | Mesures et preuves conformes aux objectifs retenus (≥ 90). |

---

## 14. Organisation Git et règles de collaboration

- `CODEOWNERS` aide à désigner les relecteurs, mais ne rend pas à lui seul la revue obligatoire. Configurer également les règles de protection de branche GitHub : approbation requise et contrôles CI requis.

| Règle | Application |
|---|---|
| Branche `main` | Protégée ; aucun push direct. |
| Branches de travail | `feat/jX-module` pour les fonctionnalités et `fix/description` pour les corrections. |
| Pull Request | Une PR correspond à une fonctionnalité ou à un changement cohérent. |
| Relecture croisée | L'autre membre relit avant le merge. |
| CI | Les contrôles requis doivent réussir avant fusion. |
| Secrets | Aucun `.env` réel, mot de passe, clé ou jeton dans Git. |
| Commits | Petits commits descriptifs, réguliers et associés à une tâche Trello. |

---

## 15. Périmètre de livraison sur huit jours

| Jour | Résultat attendu | Priorité |
|---|---|---|
| J1 | Architecture, modélisation, maquettes, contrat OpenAPI initial, dépôt et backlog. | Fondation |
| J2 | Socle Laravel/React, PostgreSQL, authentification, Docker et CI initiale. | Obligatoire |
| J3 | Demandes à quatre types, offres et interfaces associées. | Obligatoire |
| J4 | Cycle de mission, étapes, preuves et confirmation de remise. | Obligatoire |
| J5 | Messagerie temps réel, détection des contacts et corpus de tests. *(rôles inversés)* | Obligatoire |
| J6 | Paiement simulé, confirmations, webhooks et litiges. | Obligatoire |
| J7 | Appels audio LiveKit, PWA hors ligne, sécurité et tests E2E. | Obligatoire |
| J8 | Recette finale, corrections, documentation, déploiement et soutenance. | Livraison |

Les fonctionnalités secondaires et bonus (F15 notifications push, F16 avis/jalons avancés, classifieur Python, appel vidéo, supervision) ne doivent être abordées qu'après stabilisation des fonctionnalités obligatoires. En cas de retard, réduire le périmètre optionnel plutôt que supprimer les tests ou les contrôles de sécurité essentiels.

---

## 16. Checklist de validation de l'architecture

- ☐ Le dépôt contient `api/`, `front/`, `infra/`, `docs/`, `bruno/`, `scripts/` et `.github/`.
- ☐ Le backend est un monolithe modulaire Laravel et non un ensemble de microservices.
- ☐ Le contrat OpenAPI est versionné et utilisé par le frontend et Bruno.
- ☐ Les demandes partagent un moteur unique avec validation spécifique à chaque type.
- ☐ Les autorisations sont vérifiées côté backend par rôle et par ressource.
- ☐ La modération intervient avant la diffusion des contenus concernés.
- ☐ Les transitions de mission et de paiement sont contrôlées côté serveur.
- ☐ `payment_entries` est append-only (trigger + droits DB).
- ☐ `missions.code_remise_hash` est un OTP haché à usage unique.
- ☐ Les fichiers sensibles sont privés et servis après contrôle d'accès.
- ☐ Les réseaux edge/app/data sont réellement cloisonnés.
- ☐ PostgreSQL et Redis ne publient pas de ports non nécessaires.
- ☐ Les flux LiveKit/WebRTC disposent de leurs ports média dédiés.
- ☐ La PWA ne met pas en cache les données sensibles ou les jetons.
- ☐ Les tests backend, frontend et E2E sont présents et exécutables.
- ☐ La protection de `main` impose revue et contrôles CI.
- ☐ Les secrets sont absents du dépôt et contrôlés par Gitleaks.

---

## 17. Décision finale

Architecture retenue : **monorepo, monolithe modulaire Laravel, API REST versionnée, PWA React, PostgreSQL, Redis, Docker avec trois réseaux cloisonnés, WAF ModSecurity/OWASP CRS, LiveKit pour l'audio, OpenAPI comme contrat de référence et pipeline GitHub Actions.**

Le schéma des tables fait foi dans `docs/modélisation/contenu.md` (MCD/MLD) ; les choix structurants sont tracés dans `docs/adr/`. Toute modification importante doit être discutée par les deux développeurs, documentée et, si elle modifie une décision structurante, enregistrée dans `docs/adr/`.

---

## Annexe — Glossaire technique

| Terme | Explication simple |
|---|---|
| Monorepo | Un seul dépôt Git contenant plusieurs parties du même projet. |
| Monolithe modulaire | Une seule application déployable, organisée en modules métier séparés. |
| API-first | Le contrat d'API est défini avant ou en parallèle de l'implémentation. |
| OpenAPI | Format standard pour décrire les routes, entrées et réponses d'une API. |
| PWA | Application web installable qui peut fournir certaines fonctions hors connexion. |
| JSONB | Type PostgreSQL permettant de stocker des données JSON avec des capacités d'indexation. |
| Idempotence | Une même opération répétée ne doit pas produire plusieurs effets indésirables. |
| Webhook | Notification HTTP envoyée par un système à un autre lorsqu'un événement survient. |
| HMAC | Mécanisme de signature permettant de vérifier l'authenticité et l'intégrité d'un message. |
| WAF | Pare-feu applicatif qui inspecte les requêtes HTTP pour détecter des attaques. |
| WebRTC | Technologie permettant des communications audio/vidéo en temps réel entre navigateurs. |
| TURN | Service relais utilisé lorsque deux participants ne peuvent pas établir directement une connexion média. |
| CI/CD | Automatisation des vérifications, tests, builds et éventuellement déploiements. |
| BOLA | Faille où un utilisateur accède à une ressource appartenant à un autre utilisateur faute de contrôle d'autorisation. |
| Append-only | Table dont les lignes ne peuvent être ni modifiées ni supprimées (journal). |
