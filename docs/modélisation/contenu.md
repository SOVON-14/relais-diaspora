# Relais Diaspora — Modelisation MCD / MLD

**Projet de fin de sequence — 8 jours — binôme**

Document de reference pour l'equipe de developpement. Methode : **Merise** (MCD conceptuel → MLD relationnel). Base cible : **PostgreSQL 18**. Projet : PWA de services a distance (courses, services, maisons vides, suivi de construction) avec paiement sequestre simule, chat, appel audio et protection des contacts.

**Livrables associes** : diagrammes editables draw.io dans `drawio/` (`MCD.drawio`, `MLD.drawio` et `Comportements.drawio` — ouvrables et modifiables sur app.diagrams.net), document DOCX/PDF de presentation.

---

## 1. Analyse des besoins fonctionnels

Les modules du cahier des charges (M = obligatoire) et les donnees qu'ils exigent :

| Module | Donnees necessaires |
|---|---|
| F1 Comptes | utilisateurs, rôles, statuts, OTP, pieces des intervenants |
| F2–F5 Demandes | 1 moteur unique + champs variables par type (course, service, maison, construction) |
| F6 Offres | propositions prix/delai des intervenants, choix unique par le client |
| F7–F8 Suivi & remise | mission, machine a etats, etapes/preuves, code de remise unique |
| F9–F10 Chat & detection | messages rattaches a la mission, journal de detection, alertes |
| F11 Appels | jeton LiveKit (pas de table : session temps reel, voir §5.5) |
| F12 Paiement | paiement a 6 etats, webhook signe, journal d'ecritures immuable |
| F13 Back-office | validation des comptes, file d'alertes, litiges |
| F14 PWA | donnees deja couvertes (cache côte client) |
| F16 Avis / jalons (S) | note post-clôture ; jalons construction (couvert par `mission_steps`) |

---

## 2. MCD — Modele Conceptuel de Donnees

### 2.1 Entites et associations

Notation : `#` identifiant, `*` attribut obligatoire, `?` optionnel. Cardinalites au format (min, max).

#### Entite UTILISATEUR

Identifiant : `#id`. Attributs :
- `pseudonyme*` (40) — seul nom affiche, jamais le vrai nom
- `email*` — unique, **jamais expose aux autres utilisateurs**
- `mot_de_passe*` — hache
- `role*` ∈ {client, intervenant, responsable, admin}
- `statut*` ∈ {en_attente, valide, rejete, suspendu}
- `consentement_le` — preuve du consentement (loi togolaise 2019-0148)
- `langue` — defaut `fr`
- `pays_id`, `ville_id`, `quartier_id` — FK vers les tables de reference `pays`, `villes`, `quartiers` (listes contrôlees, ex. Togolais a Lome — Adidogome s'ecrit une seule fois)
- `photo_chemin` — avatar, disque prive
- `supprime_le` — anonymisation sur demande

Un même compte peut cumuler les cas client et intervenant : les associations portent des **rôles** explicites.

#### Entite DEMANDE

Identifiant : `#id`. Attributs : `type*` ∈ {course, service, maison, construction}, `titre*`, `description*`, `lieu`, `budget_plafond` (FCFA, entier ; optionnel pour `maison`), `delai_souhaite`, `statut*` ∈ {brouillon, publiee, attribuee, en_cours, cloturee, annulee}, `details` (attributs variables par type, voir §2.4), dates techniques.

#### Association porteuse OFFRE (DEMANDE ↔ INTERVENANT)

Une offre est une association porteuse d'attributs entre une demande et un intervenant.
- `prix*` (entier FCFA), `delai*`, `message`, `statut*` ∈ {proposee, acceptee, refusee, retiree, expiree}

Cardinalites : DEMANDE (1,1) — (0,N) OFFRE — (1,1) INTERVENANT
- Rôle côte demande : « reçoit les offres de »
- Rôle côte utilisateur : « propose, en tant qu'intervenant »

#### Association porteuse MISSION (OFFRE ↔ DEMANDE, porteuse des participants)

La mission materialise l'acceptation d'une offre. Elle est rattachee a l'offre acceptee et a la demande ; client et intervenant s'en deduisent par jointure (DEMANDE.client, OFFRE.intervenant) — **pas de redondance** des FK.
- `statut*` ∈ {attribuee, en_cours, preuve_deposee, en_route, livree, confirmee, litige, annulee}
- `code_remise_hash` — OTP de remise hache, a usage unique
- `adresse_visible_le` — pour `maison` : trace du deblocage de l'adresse apres acceptation
- `cloturee_le`

Cardinalites : OFFRE (1,1) — (0,1) MISSION ; DEMANDE (1,1) — (0,1) MISSION
- Une offre donne au plus une mission ; une demande donne au plus une mission ; une mission exige une offre **acceptee** et une demande **attribuee**.

#### Entite DOCUMENT (pieces de l'intervenant)

`#id`, `type*` ∈ {cni, justificatif, autre}, `chemin*` (disque prive), `statut*` ∈ {en_attente, acceptee, refusee}, `motif_refus`.
Association : UTILISATEUR (1,1) — (0,N) DOCUMENT.

#### Entite OTP

`#id`, `objet*` ∈ {inscription, remise, paiement}, `code_hash*` (jamais en clair), `expire_le*`, `consomme_le`, `tentatives`.
Association : UTILISATEUR (0,1) — (0,N) OTP (un OTP peut exister avant la creation du compte → `user_id` nullable, cible par email).

#### Association porteuse ETAPE (MISSION ↔ UTILISATEUR auteur)

- `type*` ∈ {depart, etape, preuve, compte_rendu, litige}
- `commentaire`, `chemin_photo` (disque prive, EXIF supprimees), `position*`
- Horodatage serveur uniquement (`trace_le`), pas de modification possible.

Cardinalites : MISSION (1,1) — (1,N) ETAPE ; UTILISATEUR (0,N) — (1,N) ETAPE (auteur).

#### Association porteuse MESSAGE (MISSION ↔ UTILISATEUR auteur)

- `contenu*` — texte brut reçu
- `contenu_affiche*` — version eventuellement masquee par le detecteur
- `flag_contact*` — true si le detecteur a masque

Cardinalites : MISSION (1,1) — (0,N) MESSAGE ; UTILISATEUR (0,N) — (1,N) MESSAGE.

#### Entite ALERTE

`#id`, `type*` ∈ {contact_coordonnees, contact_responsable, contournement, recidive, litige}, `extrait*` (masque), `score*` (0–1), `statut*` ∈ {nouvelle, en_cours, traitee}, `decision`, `traitee_le`.

Associations (toutes optionnelles côte cible) :
- VISE_UTILISATEUR : ALERTE (1,1) — (0,N) UTILISATEUR (« auteur du contenu signale »)
- CONCERNE_MISSION : ALERTE (0,1) — (0,N) MISSION
- CONCERNE_MESSAGE : ALERTE (0,1) — (0,N) MESSAGE
- TRAITEE_PAR : ALERTE (0,1) — (0,N) UTILISATEUR (rôle responsable)

#### Association porteuse AVIS (MISSION ↔ UTILISATEUR client)

`note*` (1–5), `commentaire`.
Cardinalites : MISSION (1,1) — (0,1) AVIS ; UTILISATEUR (1,1) — (0,N) AVIS.

#### Association porteuse PAIEMENT (MISSION)

La mission donne lieu a au plus un paiement ; le paiement n'existe qu'apres acceptation.
- `montant*` (entier FCFA — copie du prix de l'offre acceptee, fige le montant au moment du paiement)
- `statut*` ∈ {initie, attente_fonds, sequestre, versement_envoye, attente_confirmation, cloture, litige}
- `cle_idempotence*` — unique, anti double-clic / webhook rejoue
- `preuve_remise` — reference de la remise (code OTP verifie)

Cardinalites : MISSION (1,1) — (0,1) PAIEMENT.

#### Entite ECRITURE (journal de paiement, append-only)

`#id`, `sens*` ∈ {debit, credit, blocage, deblocage}, `montant*`, `reference*` (ex. `PSP-2026-…`, `HOOK-…`), `motif*`, `trace_le*`.
Association : PAIEMENT (1,1) — (1,N) ECRITURE.
Regle : aucune modification ni suppression — garantie par trigger SQL et absence de route d'ecriture.

### 2.2 Diagrammes MCD

Diagramme draw.io : `drawio/MCD.drawio` — 3 pages :

- **Page 1 « MCD 1 - Coeur metier »** : UTILISATEUR, DEMANDE, OFFRE, MISSION, PAIEMENT, ECRITURE
- **Page 2 « MCD 2 - Communication »** : MESSAGE, ETAPE, AVIS (associations porteuses MISSION—UTILISATEUR)
- **Page 3 « MCD 3 - Moderation »** : OTP, DOCUMENT, ALERTE

Pour exporter en PNG/PDF : ouvrir le fichier sur app.diagrams.net → Exporter.

### 2.3 Regles de gestion (RG)

| # | Regle |
|---|---|
| RG1 | Un utilisateur `intervenant` ne devient `valide` qu'apres contrôle d'un `responsable` sur ses `DOCUMENT`. |
| RG2 | Une `DEMANDE` passe `publiee` → `attribuee` quand une `OFFRE` est acceptee ; les autres offres passent `refusee`, dans la même transaction. |
| RG3 | Une `MISSION` n'existe que si une `OFFRE` est `acceptee` ; `request_id` et `offer_id` sont uniques. |
| RG4 | Les transitions de `MISSION.statut` et `PAIEMENT.statut` sont une machine a etats contrôlee côte serveur ; toute transition non prevue est refusee. |
| RG5 | Le `code_remise` (OTP) est a usage unique, expire, et n'est verifiable que par le client de la mission. |
| RG6 | Pour `type=maison`, l'adresse n'est exposee qu'apres acceptation (`adresse_visible_le` renseigne). |
| RG7 | Tout texte (message, description, commentaire d'etape, avis, message d'offre) passe le detecteur de contacts **avant** diffusion ; si detection → `contenu_affiche` masque + `ALERTE` creee. |
| RG8 | 3 detections en 7 jours (parametrable) → alerte `recidive`, restriction du compte decidee par un humain. |
| RG9 | `PAIEMENT` suit : initie → attente_fonds → sequestre → versement_envoye → attente_confirmation → cloture ; litige possible depuis `sequestre` (contestation) ou `attente_confirmation` (non reçu / 72 h). |
| RG10 | `cle_idempotence` unique : un double clic ou webhook rejoue ne produit qu'une seule ecriture dans `ECRITURE`. |
| RG11 | Les montants sont des entiers FCFA ; `ECRITURE` est append-only. |
| RG12 | Un `AVIS` n'est possible qu'apres `PAIEMENT.statut = cloture`. |
| RG13 | Les `OTP` sont haches, a expiration, tentatives bornees (5). |

### 2.4 Attributs variables par type de demande (`details`)

| Type | Cles JSON attendues |
|---|---|
| course | `articles[] {nom, quantite}`, `recu_achat` bool |
| service | `categorie` ∈ {menage, bricolage, informatique, autre}, `rendez_vous_le`, `adresse_intervention` |
| maison | `periode_debut`, `periode_fin`, `frequence_visite`, `adresse` (masquee tant que non attribuee) |
| construction | `chantier`, `devis_requis` bool, `budget_prevu` |

Decision : attribut en `jsonb` plutôt que 4 associations filles — justifiee en ADR (un seul formulaire/endpoint, validation par Form Request par type). L'alternative 1CN « pure » (DEMANDE_COURSE, DEMANDE_SERVICE…) est documentee en contre-proposition.

---

## 3. MLD — Modele Logique de Donnees

### 3.1 Tables relationnelles

| Table | PK | FK | Rôle |
|---|---|---|---|
| users | id | pays_id→pays, ville_id→villes, quartier_id→quartiers | comptes, rôles, statuts |
| pays | id | — | referentiel pays (iso_code, nom) |
| villes | id | pays_id→pays | referentiel villes |
| quartiers | id | ville_id→villes | referentiel quartiers — cle du matching par zone |
| user_documents | id | user_id→users | pieces intervenants |
| otps | id | user_id→users (null) | codes simules haches |
| requests | id | client_id→users, quartier_id→quartiers? | moteur unique des 4 types |
| offers | id | request_id→requests, intervenant_id→users | association porteuse |
| missions | id | offer_id→offers, request_id→requests (UNIQUE) | execution |
| mission_steps | id | mission_id→missions, auteur_id→users | etapes/preuves |
| messages | id | mission_id→missions, auteur_id→users | chat |
| alerts | id | user_id→users, mission_id→missions?, message_id→messages?, traitee_par→users? | moderation |
| payments | id | mission_id→missions (UNIQUE) | paiement simule |
| payment_entries | id | payment_id→payments | journal immuable |
| reviews | id | mission_id→missions (UNIQUE), auteur_id→users | avis post-clôture |

### 3.2 Definition detaillee

#### `users`
| Colonne | Type PG | Contraintes |
|---|---|---|
| id | bigint GENERATED ALWAYS AS IDENTITY | PK |
| pseudonyme | varchar(40) | NOT NULL UNIQUE |
| email | varchar(255) | NOT NULL UNIQUE |
| password_hash | varchar(255) | NOT NULL |
| role | varchar(20) | NOT NULL DEFAULT 'client' CHECK (role IN ('client','intervenant','responsable','admin')) |
| statut | varchar(20) | NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente','valide','rejete','suspendu')) |
| consentement_le | timestamptz | NOT NULL |
| langue | varchar(5) | NOT NULL DEFAULT 'fr' |
| pays_id | bigint NULL FK→pays.id |
| ville_id | bigint NULL FK→villes.id |
| quartier_id | bigint NULL FK→quartiers.id |
| photo_chemin | varchar(255) | NULL (disque prive) |
| deleted_at | timestamptz | NULL |
| created_at, updated_at | timestamptz | NOT NULL |

> `ville_id` et `quartier_id` deduisent `pays_id` par jointure — le garder en FK directe reste pratique pour les filtres sans jointure (denormalisation assumee, documentee ici).

#### `pays` / `villes` / `quartiers` — referentiels geographiques
| Table | Colonnes cles |
|---|---|
| pays | id PK, iso_code varchar(2) UNIQUE (ex. 'TG'), nom varchar(80) UNIQUE |
| villes | id PK, pays_id FK→pays.id INDEX, nom varchar(100), UNIQUE(pays_id, nom) |
| quartiers | id PK, ville_id FK→villes.id INDEX, nom varchar(100), UNIQUE(ville_id, nom) |

> Listes contrôlees alimentees par seeder (Lome en priorite : Akpakpa, Adidogome, Be, etc.). Côte front : listes dependantes pays → ville → quartier (`GET /locations?type=&parent_id=`). Côte matching : `requests.quartier_id` permet de proposer les missions aux intervenants du même quartier.

#### `user_documents`
| id | bigint IDENTITY PK |
|---|---|
| user_id | bigint NOT NULL FK→users.id ON DELETE CASCADE, INDEX |
| type | varchar(20) CHECK IN ('cni','justificatif','autre') |
| chemin | varchar(255) NOT NULL |
| statut | varchar(20) DEFAULT 'en_attente' |
| motif_refus | text NULL |
| created_at | timestamptz NOT NULL |

#### `otps`
| id | bigint IDENTITY PK |
|---|---|
| user_id | bigint NULL FK→users.id ON DELETE SET NULL, INDEX |
| email_cible | varchar(255) NULL (si pre-inscription) |
| objet | varchar(20) CHECK IN ('inscription','remise','paiement') |
| code_hash | varchar(255) NOT NULL |
| expire_le | timestamptz NOT NULL |
| consomme_le | timestamptz NULL |
| tentatives | smallint DEFAULT 0 |
| created_at | timestamptz NOT NULL |

#### `requests`
| id | bigint IDENTITY PK |
|---|---|
| client_id | bigint NOT NULL FK→users.id, INDEX |
| type | varchar(20) CHECK IN ('course','service','maison','construction') |
| titre | varchar(140) NOT NULL |
| description | text NOT NULL |
| lieu | varchar(255) NOT NULL (libelle affiche) |
| quartier_id | bigint NULL FK→quartiers.id, INDEX (matching par zone) |
| budget_plafond | integer NULL CHECK (budget_plafond > 0) |
| delai_souhaite | varchar(100) NULL |
| statut | varchar(20) DEFAULT 'brouillon' CHECK IN ('brouillon','publiee','attribuee','en_cours','cloturee','annulee') |
| details | jsonb NOT NULL DEFAULT '{}' |
| created_at, updated_at | timestamptz |

Index : `(type, statut)` (annuaire public), `(client_id, created_at DESC)`.

#### `offers`
| id | bigint IDENTITY PK |
|---|---|
| request_id | bigint NOT NULL FK→requests.id ON DELETE CASCADE |
| intervenant_id | bigint NOT NULL FK→users.id |
| prix | integer NOT NULL CHECK (prix > 0) |
| delai | varchar(100) NOT NULL |
| message | text NULL |
| statut | varchar(20) DEFAULT 'proposee' CHECK IN ('proposee','acceptee','refusee','retiree','expiree') |
| created_at, updated_at | timestamptz |

Index : `(request_id)`, `(intervenant_id, statut)` ; **index unique partiel** `UNIQUE (request_id) WHERE statut='acceptee'`.

#### `missions`
| id | bigint IDENTITY PK |
|---|---|
| offer_id | bigint NOT NULL FK→offers.id |
| request_id | bigint NOT NULL FK→requests.id **UNIQUE** |
| statut | varchar(30) DEFAULT 'attribuee' CHECK IN ('attribuee','en_cours','preuve_deposee','en_route','livree','confirmee','litige','annulee') |
| code_remise_hash | varchar(255) NULL |
| adresse_visible_le | timestamptz NULL |
| cloturee_le | timestamptz NULL |
| created_at, updated_at | timestamptz |

Index : `(statut)`, `(request_id)` (unique).

#### `mission_steps`
| id | bigint IDENTITY PK |
|---|---|
| mission_id | bigint NOT NULL FK→missions.id ON DELETE CASCADE, INDEX |
| auteur_id | bigint NOT NULL FK→users.id |
| type | varchar(20) CHECK IN ('depart','etape','preuve','compte_rendu','litige') |
| commentaire | text NULL |
| chemin_photo | varchar(255) NULL |
| position | smallint NOT NULL |
| trace_le | timestamptz NOT NULL |

#### `messages`
| id | bigint IDENTITY PK |
|---|---|
| mission_id | bigint NOT NULL FK→missions.id, INDEX |
| auteur_id | bigint NOT NULL FK→users.id |
| contenu | text NOT NULL |
| contenu_affiche | text NOT NULL |
| flag_contact | boolean NOT NULL DEFAULT false |
| trace_le | timestamptz NOT NULL |

Index : `(mission_id, trace_le)` ; pas d'UPDATE/DELETE (journal).

#### `alerts`
| id | bigint IDENTITY PK |
|---|---|
| type | varchar(30) CHECK IN ('contact_coordonnees','contact_responsable','contournement','recidive','litige') |
| user_id | bigint NOT NULL FK→users.id, INDEX |
| mission_id | bigint NULL FK→missions.id |
| message_id | bigint NULL FK→messages.id |
| extrait | varchar(140) NOT NULL |
| score | numeric(4,3) NOT NULL |
| statut | varchar(20) DEFAULT 'nouvelle' CHECK IN ('nouvelle','en_cours','traitee') |
| decision | text NULL |
| traitee_par | bigint NULL FK→users.id |
| created_at, traitee_le | timestamptz |

#### `payments`
| id | bigint IDENTITY PK |
|---|---|
| mission_id | bigint NOT NULL FK→missions.id **UNIQUE** |
| montant | integer NOT NULL CHECK (montant > 0) |
| statut | varchar(30) DEFAULT 'initie' CHECK IN ('initie','attente_fonds','sequestre','versement_envoye','attente_confirmation','cloture','litige') |
| cle_idempotence | varchar(64) NOT NULL UNIQUE |
| preuve_remise | varchar(255) NULL |
| created_at, updated_at, cloturee_le | timestamptz |

#### `payment_entries` — append-only
| id | bigint IDENTITY PK |
|---|---|
| payment_id | bigint NOT NULL FK→payments.id, INDEX |
| sens | varchar(20) CHECK IN ('debit','credit','blocage','deblocage') |
| montant | integer NOT NULL |
| reference | varchar(100) NOT NULL |
| motif | varchar(255) NOT NULL |
| trace_le | timestamptz NOT NULL |

Contraintes : pas de `updated_at` ; trigger `BEFORE UPDATE OR DELETE → RAISE EXCEPTION` ; rôle applicatif sans droit d'ecriture UPDATE/DELETE.

#### `reviews`
| id | bigint IDENTITY PK |
|---|---|
| mission_id | bigint NOT NULL FK→missions.id **UNIQUE** |
| auteur_id | bigint NOT NULL FK→users.id |
| note | smallint CHECK (note BETWEEN 1 AND 5) |
| commentaire | text NULL |
| trace_le | timestamptz NOT NULL |

### 3.3 Verification de normalisation (1FN–3FN)

- **1FN** : toutes les tables sont en 1FN ; `details` est le seul attribut non atomique, isole dans une colonne `jsonb` dediee et valide par schema applicatif — exception assumee et documentee (ADR-03).
- **2FN** : toutes les tables ont une PK sur une seule colonne (`id`) → 2FN automatiquement satisfaite.
- **3FN** : aucun attribut non cle ne depend d'un autre attribut non cle. Points verifies :
  - `payments.montant` depend de `payments.mission_id` (cle etrangere), pas d'un attribut non cle → conforme. La redondance volontaire avec `offers.prix` est **figee au moment du paiement** (traçabilite comptable) — justifiee, pas une anomalie.
  - `mission_steps`/`messages` portent `auteur_id` et non le pseudonyme → pas de transitivite.
  - `alerts.extrait` est une copie masquee du contenu : depend de `message_id`, mais sert d'archive même si le message est purge → decision de conservation documentee.
- **Integrite referentielle** : FK sur toutes les relations ; `ON DELETE` restrictif par defaut, `CASCADE` uniquement sur les donnees de mission (steps, messages) et documents ; `SET NULL` pour les cibles optionnelles d'`alerts`.

### 3.4 Ambiguïtes metier signalees

1. **`details` jsonb vs 4 tables filles** : le CDC impose « un seul moteur de demandes avec quatre types ; seuls quelques champs changent ». Le jsonb est l'option la plus econome ; si le formateur exige des cardinalites par type, basculer sur `request_course`, `request_service`, `request_maison`, `request_construction` (1-1 avec `requests`) — la migration est triviale car `details` est deja isole.
2. **Adresse de la maison** : stockee dans `requests.details.adresse` mais jamais renvoyee par l'API tant que `missions.adresse_visible_le` est NULL.
3. **Numero de telephone** : aucune table ne le contient ; l'OTP simule passe par `email_cible` ou un champ chiffre — a confirmer avec le formateur si un `phone` chiffre est exige.
4. **Jalons de construction (F16, priorite S)** : couverts par `mission_steps.type='etape'` + `details.budget_prevu` ; pas de table dediee en M-priority.
5. **Notifications push (F15, S)** : non modelisees — tokens devices a ajouter si le module est traite (`device_tokens`).
6. **Ordre des statuts mission** : la sequence `preuve_deposee → en_route → livree` est contre-intuitive (une preuve deposee avant le depart ?). Proposition : `attribuee → en_cours → en_route → livree → preuve_deposee → confirmee`. **a confirmer avec Jeovani** avant de figer la machine a etats.

### 3.5 Diagrammes MLD

Diagramme draw.io : `drawio/MLD.drawio` — 3 pages :

- **Page 1 « MLD 1 - Noyau »** : users, requests, offers, missions, payments, otps, user_documents
- **Page 2 « MLD 2 - Communication »** : mission_steps, messages, alerts, reviews
- **Page 3 « MLD 3 - Paiement append-only »** : payments / payment_entries + machine a etats

## 4. Diagrammes de comportement (CDC §08)

Diagramme draw.io : `drawio/Comportements.drawio` — 4 pages :

- **« Etats - Mission »** : attribuee → en_cours → preuve_deposee → en_route → livree → confirmee ; litige et annulee en branches (ordre `preuve_deposee → en_route` a confirmer avec Jeovani)
- **« Etats - Paiement »** : initie → attente_fonds → sequestre → versement_envoye → attente_confirmation → cloture ; litige depuis sequestre (contestation) ou attente_confirmation (non reçu / 72 h) ; chaque transition = une ecriture `payment_entries`
- **« Sequence - Paiement »** : client → API → PSP simule (webhook HMAC) → PostgreSQL ; double confirmation par `code_remise` OTP
- **« Sequence - Appel audio »** : `POST /missions/{id}/call-token` → jeton LiveKit court → room WebRTC via SFU/TURN ; l'API ne transporte jamais le media
