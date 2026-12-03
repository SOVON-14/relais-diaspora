# RELAIS DIASPORA — Architecture systeme

**Monorepo • Monolithe modulaire • API-first • PWA**

Document editable — destine a guider l'implementation, l'integration et la livraison. Version 1.1 — harmonisee avec le MCD/MLD (`docs/modelisation/contenu.md`), qui fait foi pour le schema des tables.

---

## 1. Objet et principes directeurs

Ce document presente l'architecture systeme pour Relais Diaspora. Elle reprend la structure monorepo et integre les ajustements necessaires pour clarifier les responsabilites, securiser les echanges et rendre le developpement realisable par deux developpeurs en huit jours.

### 1.1 Decision d'architecture

Relais Diaspora est construit sous la forme d'un **monolithe modulaire Laravel** exposant une API versionnee, consommee par une PWA React. Il ne faut pas transformer le projet en microservices : les modules metier restent dans une seule application backend et partagent une base PostgreSQL.

### 1.2 Principes a respecter

- **Monorepo** : un depôt GitHub unique pour l'API, la PWA, l'infrastructure, les tests et la documentation.
- **API-first** : le contrat `api/openapi.yaml` est la reference commune du frontend, du backend et de la collection Bruno.
- **Monolithe modulaire** : responsabilites metier separees sans multiplier les services deployables.
- **Securite par defaut** : permissions par rôle et par ressource, stockage prive, secrets hors Git et reseaux internes.
- **Livraison incrementale** : chaque journee doit produire un increment integre et testable.
- **Pragmatisme** : les fonctionnalites obligatoires passent avant les options et les bonus.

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
                PostgreSQL       Redis       Stockage prive
                               cache/queue    fichiers/photos
                                   |
                              Worker Laravel

Appels audio : navigateur <---- WebRTC / TURN ----> LiveKit
(chemin media distinct du proxy HTTP/WAF)
```

LiveKit est un composant separe pour les flux audio WebRTC. Les echanges de signalisation et les medias ne doivent pas être traites comme de simples requêtes HTTP traversant le WAF : le endpoint `/api/v1/missions/{id}/call-token` delivre un jeton LiveKit de courte duree aux seuls participants de la mission.

---

## 3. Structure finale du depôt GitHub

La structure ci-dessous constitue l'arborescence de reference. Les dossiers peuvent être crees progressivement selon le planning, mais les conventions de nommage doivent rester stables.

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
│   ├── openapi.yaml                  # Contrat API de reference
│   ├── routes/
│   │   ├── api.php                   # Routes /api/v1
│   │   ├── channels.php              # Autorisation des canaux prives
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
│   │   └── types/                    # Types generes depuis OpenAPI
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
│   ├── modelisation/
│   │   ├── contenu.md                # MCD + MLD : reference du schema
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

## 4. Responsabilites des composants

| Composant | Responsabilite principale | Regles |
|---|---|---|
| `api/` | Authentification, regles metier, API, autorisations et persistance. | Aucune logique metier importante dans les contrôleurs. |
| `front/` | Parcours utilisateurs, interfaces, formulaires, PWA et appels API. | Ne jamais considerer les contrôles frontend comme une securite suffisante. |
| PostgreSQL | Stockage relationnel des donnees metier. | Contraintes, transactions et migrations versionnees. |
| Redis | Cache, files de travaux et support temps reel si necessaire. | Ne pas y stocker de secrets ou donnees metier durables. |
| Nginx | Servir la PWA et router API/WebSocket vers les services internes. | Pas d'exposition directe de Laravel. |
| WAF | Inspection HTTP/HTTPS avec ModSecurity et OWASP CRS. | Exclusions ciblees, documentees et testees. |
| LiveKit | Transport des appels audio WebRTC. | Jetons courts generes côte serveur et droits verifies. |
| Bruno | Scenarios reproductibles de test des endpoints. | Collection alignee sur OpenAPI. |
| GitHub Actions | Lint, tests, contrôles de securite et builds. | Une PR ne fusionne pas si les contrôles obligatoires echouent. |

---

## 5. Organisation interne du backend Laravel

Regle de simplicite : creer une Action ou un Service lorsqu'il existe une responsabilite reelle. eviter les classes vides, les abstractions prematurees et les couches qui ne font que transmettre les appels.

| Couche | Emplacement | Rôle |
|---|---|---|
| Entree HTTP | `Http/Controllers` | Recevoir la requête, appeler le cas d'utilisation et retourner la reponse. |
| Validation | `Http/Requests` | Valider les donnees entrantes selon les regles et le type de demande. |
| Cas d'utilisation | `Actions/` | Orchestrer une operation metier precise, par exemple accepter une offre. |
| Logique reutilisable | `Services/` | Moderation, messagerie, paiement, integration LiveKit. |
| Persistance | `Models/` | Representer les entites et leurs relations. |
| Autorisation | `Policies/` | Contrôler les droits selon le rôle et la ressource ciblee. |
| Transitions | `StateMachines/` | Autoriser uniquement les changements d'etat prevus. |
| Asynchrone | `Jobs/`, `Events/`, `Listeners/` | Notifications, relances et traitements differes. |

**Tables metier (reference MLD)** : `users`, `user_documents`, `otps`, `requests`, `offers`, `missions`, `mission_steps`, `messages`, `alerts`, `payments`, `payment_entries`, `reviews`. Le detail des colonnes, types et contraintes est dans `docs/modelisation/contenu.md` §3.

---

## 6. Modele des demandes a quatre types

Le projet conserve un **moteur unique de demandes**. Les quatre types ne deviennent pas quatre modules ou quatre tables metier independantes. Les champs communs restent dans la table `requests` ; les informations specifiques sont placees dans un champ JSONB `details`, valide côte serveur par type.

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

Cles JSONB attendues dans `details` (validees par Form Request selon `type`) :

| Type | Cles |
|---|---|
| `course` | `articles[] {nom, quantite}`, `recu_achat` bool |
| `service` | `categorie` (menage/bricolage/informatique/autre), `rendez_vous_le`, `adresse_intervention` |
| `maison` | `periode_debut`, `periode_fin`, `frequence_visite`, `adresse` (masquee tant que non attribuee) |
| `construction` | `chantier`, `devis_requis` bool, `budget_prevu` |

Les regles de validation doivent être strictes : une demande de construction ne doit pas accepter les proprietes reservees a une course. Les champs utilises pour rechercher, filtrer, trier ou etablir des relations doivent rester des colonnes structurees plutôt que d'être enfouis dans JSONB.

---

## 7. Moderation et detection des coordonnees

```
Services/Moderation/
├── ContactDetector.php
├── TextNormalizer.php
├── ContactRules.php
├── ModerationScorer.php
├── ModerationDecision.php
└── ModerationLogger.php
```

Pipeline recommande : **reception → normalisation → regles → score → decision → journalisation**.

- La moderation est centralisee côte backend et executee **avant la diffusion** du contenu.
- Les contenus concernes : messages du chat, descriptions de demandes, commentaires d'etapes, avis, messages d'offres.
- Decisions : `autoriser`, `masquer` (`contenu_affiche` caviarde + `flag_contact=true`), `alerter` (contact de responsable, contournement, recidive → `alerts`).
- Recidive : 3 detections en 7 jours (parametrable) → restriction decidee par un humain.
- Tester les faux positifs : prix, quantites, dates, references et numeros de commande doivent passer.
- Corpus : `api/tests/Corpus/detection-corpus.json` — 60 messages (30 a bloquer, 30 legitimes). Objectifs : **rappel ≥ 90 %, precision ≥ 85 %**, mesures par `scripts/detect-eval.py`.

---

## 8. Paiement : etats, contrôles et traçabilite

Le paiement est **simule** pour la realisation du projet. Le backend reste l'autorite sur l'etat du paiement ; le frontend ne peut pas declarer lui-même une transaction comme reussie ou clôturee.

### 8.1 Machine a etats

| etat | Signification |
|---|---|
| `initie` | Le client lance le paiement (`POST /payments`, `cle_idempotence` unique). |
| `attente_fonds` | Le simulateur PSP attend ou traite la confirmation de paiement. |
| `sequestre` | Les fonds simules sont bloques ; la mission demarre. |
| `versement_envoye` | Le client a valide la remise (code OTP de remise verifie, `preuve_remise`). |
| `attente_confirmation` | L'intervenant verifie la reception de son paiement. |
| `cloture` | Reception confirmee, reçu genere ; un avis devient possible. |
| `litige` | Contestation depuis `sequestre`, ou non-reçu / delai 72 h depasse depuis `attente_confirmation`. Un responsable verse ou rembourse ; la decision est tracee (`alerts.decision` + `payment_entries`). |

Toute transition non prevue est refusee côte serveur (HTTP 422). Le `montant` est fige au moment du paiement (= prix de l'offre acceptee).

### 8.2 Contrôles

- Transitions contrôlees par `PaymentStateMachine`.
- Webhooks authentifies par **signature HMAC** + horodatage verifie ; endpoint `POST /api/v1/webhooks/psp`.
- evenements entrants traites de maniere **idempotente** (`cle_idempotence` unique) : un double clic ou un webhook rejoue ne produit qu'un seul effet.
- ecritures historisees dans `payment_entries` : **append-only** — pas d'`updated_at`, trigger `BEFORE UPDATE OR DELETE → RAISE`, rôle DB sans droits d'ecriture.
- Le litige est un parcours distinct avec decision du responsable ; il ne doit pas provoquer une clôture automatique.
- Les confirmations par OTP restent simulees et doivent être clairement presentees comme telles.
- Le code de remise (`missions.code_remise_hash`, OTP hache a usage unique) valide la livraison avant `versement_envoye`.

---

## 9. Stockage prive et securite des fichiers

- Les photos de mission, reçus et pieces (`user_documents`) sont conserves sur un **disque prive** ou un volume Docker non expose (`storage/app/private`).
- Aucun acces HTTP direct au repertoire `storage/app/private`.
- Le telechargement passe par une route backend qui verifie l'identite et les autorisations sur la ressource.
- Valider le type MIME reel, la taille et les extensions autorisees.
- Retirer les metadonnees EXIF des images ; l'horodatage faisant foi est celui du serveur (`trace_le`), jamais celui de l'appareil.
- Ne jamais inclure de secrets, cles privees ou mots de passe dans Git, les images Docker ou les fichiers de configuration versionnes.

---

## 10. Reseaux Docker et exposition des ports

Les trois reseaux `edge`, `app` et `data` doivent être definis dans `docker-compose.yml`. Le cloisonnement doit être verifie par la configuration effective des services, et non uniquement par les noms des reseaux.

- Ne publier aucun port PostgreSQL ou Redis vers Internet ou l'hôte en environnement de demonstration, sauf besoin local explicitement contrôle. Le reseau `data` est `internal: true`.
- L'API Laravel ne doit pas être directement exposee a Internet.
- Nginx relaie les routes `/api` et les WebSockets vers les services internes.
- LiveKit necessite les ports et protocoles media appropries ; ne pas faire passer les flux audio WebRTC par le WAF HTTP. En local, LiveKit tourne en conteneur en mode developpement ; en ligne, HTTPS est obligatoire (micro + installation PWA).
- Le WAF n'inspecte ni le WebSocket ni le WebRTC : le chat transite par l'API REST et chaque message est revalide côte serveur — le WAF ne remplace jamais la validation metier.
- Documenter les dependances reseau exactes et tester qu'un conteneur non autorise ne peut pas joindre PostgreSQL ou Redis.

---

## 11. Strategie PWA et mode hors connexion

- La PWA doit fournir une page hors connexion explicite (`offline.html`) et un comportement comprehensible lorsque le reseau est indisponible.
- Les actions sensibles (paiement, confirmation, depôt de preuve) doivent attendre une connexion et une validation serveur.
- Les missions autorisees sont consultables hors ligne, limitees aux donnees minimales deja autorisees (IndexedDB).

| Type de contenu | Comportement hors connexion recommande |
|---|---|
| Pages publiques et ressources statiques | Mise en cache possible. |
| Missions autorisees | Consultation hors ligne limitee aux donnees minimales et deja autorisees. |
| Messages prives | Pas de mise en cache persistante par defaut. |
| Paiements et operations financieres | Aucune operation hors ligne ; synchronisation/validation en ligne requise. |
| Jetons d'authentification | Ne pas placer dans le cache Workbox ou le cache HTTP. |
| Documents confidentiels | Pas de cache public ; telechargement protege et contrôle. |

---

## 12. Contrat API, generation des types et Bruno

- `api/openapi.yaml` est la source de verite des endpoints, parametres, schemas, reponses et erreurs.
- Apres toute modification du contrat, regenerer les types TypeScript dans `front/src/types`.
- Mettre a jour la collection Bruno et les exemples de requêtes concernes.
- Versionner l'API sous `/api/v1`.
- Utiliser des reponses coherentes et ne jamais exposer les e-mails ou numeros de telephone dans les API Resources — un test automatise le prouve.
- Documenter les erreurs de validation, d'autorisation, de conflit et de limitation de debit.

---

## 13. Tests et integration continue

Pipeline conseille : contrôles de formatage et lint → analyse statique → tests unitaires et fonctionnels → build frontend/backend → contrôles de securite → tests E2E lorsque l'environnement CI le permet.

| Niveau | Outil | Contrôles prioritaires |
|---|---|---|
| Backend | Pest | Authentification, permissions, demandes, offres, missions, paiement, webhooks, moderation. |
| Frontend | Vitest | Composants, hooks, validation et formatage. |
| Parcours utilisateur | Playwright | Parcours de demande, offre, mission et message bloque. |
| API manuelle/reproductible | Bruno | Scenarios API documentes et reutilisables. |
| Qualite code | Pint, ESLint, Larastan | Formatage, lint et analyse statique. |
| Securite | Gitleaks, Trivy, tests WAF | Secrets, images vulnerables et comportements de filtrage. |
| Performance/accessibilite | Lighthouse | Mesures et preuves conformes aux objectifs retenus (≥ 90). |

---

## 14. Organisation Git et regles de collaboration

- `CODEOWNERS` aide a designer les relecteurs, mais ne rend pas a lui seul la revue obligatoire. Configurer egalement les regles de protection de branche GitHub : approbation requise et contrôles CI requis.

| Regle | Application |
|---|---|
| Branche `main` | Protegee ; aucun push direct. |
| Branches de travail | `feat/jX-module` pour les fonctionnalites et `fix/description` pour les corrections. |
| Pull Request | Une PR correspond a une fonctionnalite ou a un changement coherent. |
| Relecture croisee | L'autre membre relit avant le merge. |
| CI | Les contrôles requis doivent reussir avant fusion. |
| Secrets | Aucun `.env` reel, mot de passe, cle ou jeton dans Git. |
| Commits | Petits commits descriptifs, reguliers et associes a une tâche Trello. |

---

## 15. Perimetre de livraison sur huit jours

| Jour | Resultat attendu | Priorite |
|---|---|---|
| J1 | Architecture, modelisation, maquettes, contrat OpenAPI initial, depôt et backlog. | Fondation |
| J2 | Socle Laravel/React, PostgreSQL, authentification, Docker et CI initiale. | Obligatoire |
| J3 | Demandes a quatre types, offres et interfaces associees. | Obligatoire |
| J4 | Cycle de mission, etapes, preuves et confirmation de remise. | Obligatoire |
| J5 | Messagerie temps reel, detection des contacts et corpus de tests. *(rôles inverses)* | Obligatoire |
| J6 | Paiement simule, confirmations, webhooks et litiges. | Obligatoire |
| J7 | Appels audio LiveKit, PWA hors ligne, securite et tests E2E. | Obligatoire |
| J8 | Recette finale, corrections, documentation, deploiement et soutenance. | Livraison |

Les fonctionnalites secondaires et bonus (F15 notifications push, F16 avis/jalons avances, classifieur Python, appel video, supervision) ne doivent être abordees qu'apres stabilisation des fonctionnalites obligatoires. En cas de retard, reduire le perimetre optionnel plutôt que supprimer les tests ou les contrôles de securite essentiels.

---

## 16. Checklist de validation de l'architecture

- ☐ Le depôt contient `api/`, `front/`, `infra/`, `docs/`, `bruno/`, `scripts/` et `.github/`.
- ☐ Le backend est un monolithe modulaire Laravel et non un ensemble de microservices.
- ☐ Le contrat OpenAPI est versionne et utilise par le frontend et Bruno.
- ☐ Les demandes partagent un moteur unique avec validation specifique a chaque type.
- ☐ Les autorisations sont verifiees côte backend par rôle et par ressource.
- ☐ La moderation intervient avant la diffusion des contenus concernes.
- ☐ Les transitions de mission et de paiement sont contrôlees côte serveur.
- ☐ `payment_entries` est append-only (trigger + droits DB).
- ☐ `missions.code_remise_hash` est un OTP hache a usage unique.
- ☐ Les fichiers sensibles sont prives et servis apres contrôle d'acces.
- ☐ Les reseaux edge/app/data sont reellement cloisonnes.
- ☐ PostgreSQL et Redis ne publient pas de ports non necessaires.
- ☐ Les flux LiveKit/WebRTC disposent de leurs ports media dedies.
- ☐ La PWA ne met pas en cache les donnees sensibles ou les jetons.
- ☐ Les tests backend, frontend et E2E sont presents et executables.
- ☐ La protection de `main` impose revue et contrôles CI.
- ☐ Les secrets sont absents du depôt et contrôles par Gitleaks.

---

## 17. Decision finale

Architecture retenue : **monorepo, monolithe modulaire Laravel, API REST versionnee, PWA React, PostgreSQL, Redis, Docker avec trois reseaux cloisonnes, WAF ModSecurity/OWASP CRS, LiveKit pour l'audio, OpenAPI comme contrat de reference et pipeline GitHub Actions.**

Le schema des tables fait foi dans `docs/modelisation/contenu.md` (MCD/MLD) ; les choix structurants sont traces dans `docs/adr/`. Toute modification importante doit être discutee par les deux developpeurs, documentee et, si elle modifie une decision structurante, enregistree dans `docs/adr/`.

---

## Annexe — Glossaire technique

| Terme | Explication simple |
|---|---|
| Monorepo | Un seul depôt Git contenant plusieurs parties du même projet. |
| Monolithe modulaire | Une seule application deployable, organisee en modules metier separes. |
| API-first | Le contrat d'API est defini avant ou en parallele de l'implementation. |
| OpenAPI | Format standard pour decrire les routes, entrees et reponses d'une API. |
| PWA | Application web installable qui peut fournir certaines fonctions hors connexion. |
| JSONB | Type PostgreSQL permettant de stocker des donnees JSON avec des capacites d'indexation. |
| Idempotence | Une même operation repetee ne doit pas produire plusieurs effets indesirables. |
| Webhook | Notification HTTP envoyee par un systeme a un autre lorsqu'un evenement survient. |
| HMAC | Mecanisme de signature permettant de verifier l'authenticite et l'integrite d'un message. |
| WAF | Pare-feu applicatif qui inspecte les requêtes HTTP pour detecter des attaques. |
| WebRTC | Technologie permettant des communications audio/video en temps reel entre navigateurs. |
| TURN | Service relais utilise lorsque deux participants ne peuvent pas etablir directement une connexion media. |
| CI/CD | Automatisation des verifications, tests, builds et eventuellement deploiements. |
| BOLA | Faille où un utilisateur accede a une ressource appartenant a un autre utilisateur faute de contrôle d'autorisation. |
| Append-only | Table dont les lignes ne peuvent être ni modifiees ni supprimees (journal). |
