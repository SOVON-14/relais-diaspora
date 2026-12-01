# Relais Diaspora — MLD (J1)

Modèle Logique de Données → passage au MCD. PostgreSQL 16. Convention : `bigint` PK auto, `timestamptz` pour les dates, `integer` pour les FCFA, `jsonb` pour `details`.

## Tables et colonnes

### `users`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| pseudonyme | varchar(40) | UNIQUE NOT NULL |
| email | varchar(255) | UNIQUE NOT NULL |
| password_hash | varchar(255) | NOT NULL |
| role | varchar(20) | NOT NULL DEFAULT 'client', CHECK in ('client','intervenant','responsable','admin') |
| statut | varchar(20) | NOT NULL DEFAULT 'en_attente', CHECK in ('en_attente','valide','rejete','suspendu') |
| consentement_le | timestamptz | NOT NULL |
| langue | varchar(5) | NOT NULL DEFAULT 'fr' |
| deleted_at | timestamptz | NULL |
| created_at / updated_at | timestamptz | |

### `user_documents`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| user_id | bigint | FK → users.id ON DELETE CASCADE, INDEX |
| type | varchar(20) | CHECK in ('cni','justificatif','autre') |
| chemin | varchar(255) | NOT NULL |
| statut | varchar(20) | DEFAULT 'en_attente' |
| motif_refus | text | NULL |
| created_at | timestamptz | NOT NULL |

### `otps`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| user_id | bigint | FK → users.id ON DELETE SET NULL, NULL, INDEX |
| objet | varchar(20) | CHECK in ('inscription','remise','paiement') |
| code_hash | varchar(255) | NOT NULL |
| expire_le | timestamptz | NOT NULL |
| consomme_le | timestamptz | NULL |
| tentatives | smallint | DEFAULT 0 |
| created_at | timestamptz | |

### `requests`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| client_id | bigint | FK → users.id, INDEX |
| type | varchar(20) | CHECK in ('course','service','maison','construction') |
| titre | varchar(140) | NOT NULL |
| description | text | NOT NULL |
| lieu | varchar(255) | NOT NULL |
| budget_plafond | integer | NULL (nullable : maison) |
| delai_souhaite | varchar(100) | NULL |
| statut | varchar(20) | DEFAULT 'brouillon', CHECK in ('brouillon','publiee','attribuee','en_cours','cloturee','annulee') |
| details | jsonb | NOT NULL DEFAULT '{}' |
| created_at / updated_at | timestamptz | |

> Index : `(type, statut)` pour la liste publique ; `(client_id, created_at DESC)`.

### `offers`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| request_id | bigint | FK → requests.id ON DELETE CASCADE, INDEX |
| intervenant_id | bigint | FK → users.id, INDEX |
| prix | integer | NOT NULL CHECK (prix > 0) |
| delai | varchar(100) | NOT NULL |
| message | text | NULL |
| statut | varchar(20) | DEFAULT 'proposee', CHECK in ('proposee','acceptee','refusee','retiree','expiree') |
| created_at / updated_at | timestamptz | |

> Index partiel : `CREATE UNIQUE INDEX ... ON offers(request_id) WHERE statut='acceptee'` → garantit une seule acceptée.

### `missions`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| request_id | bigint | FK → requests.id, **UNIQUE** |
| offer_id | bigint | FK → offers.id |
| client_id | bigint | FK → users.id, INDEX |
| intervenant_id | bigint | FK → users.id, INDEX |
| statut | varchar(30) | DEFAULT 'attribuee', CHECK in ('attribuee','en_cours','preuve_deposee','en_route','livree','confirmee','litige','annulee') |
| code_remise_hash | varchar(255) | NULL |
| adresse_visible_le | timestamptz | NULL |
| created_at / updated_at / cloturee_at | timestamptz | |

### `mission_steps`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| mission_id | bigint | FK → missions.id ON DELETE CASCADE, INDEX |
| auteur_id | bigint | FK → users.id |
| type | varchar(20) | CHECK in ('depart','etape','preuve','compte_rendu','litige') |
| commentaire | text | NULL |
| chemin_photo | varchar(255) | NULL |
| position | smallint | NOT NULL |
| created_at | timestamptz | NOT NULL (pas d'updated_at) |

### `messages`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| mission_id | bigint | FK → missions.id, INDEX |
| auteur_id | bigint | FK → users.id |
| contenu | text | NOT NULL |
| contenu_affiche | text | NOT NULL (masqué si flag) |
| flag_contact | boolean | DEFAULT false |
| created_at | timestamptz | NOT NULL |

> Index `(mission_id, created_at)` pour l'historique paginé.

### `alerts`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| type | varchar(30) | CHECK in ('contact_coordonnees','contact_responsable','contournement','recidive','litige') |
| user_id | bigint | FK → users.id, INDEX |
| mission_id | bigint | FK → missions.id NULL |
| message_id | bigint | FK → messages.id NULL |
| extrait | varchar(140) | NOT NULL |
| score | numeric(4,3) | NOT NULL |
| statut | varchar(20) | DEFAULT 'nouvelle' |
| decision | text | NULL |
| created_at / traitee_at | timestamptz | |

### `payments`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| mission_id | bigint | FK → missions.id, **UNIQUE** |
| montant | integer | NOT NULL CHECK (montant > 0) |
| statut | varchar(30) | DEFAULT 'initie', CHECK in ('initie','attente_fonds','seqestre','versement_envoye','attente_confirmation','cloture','litige') |
| idempotency_key | varchar(64) | UNIQUE NOT NULL |
| preuve_remise | varchar(255) | NULL |
| created_at / updated_at / cloturee_at | timestamptz | |

### `payment_entries` (append-only)
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| payment_id | bigint | FK → payments.id, INDEX |
| sens | varchar(20) | CHECK in ('debit','credit','blocage','deblocage') |
| montant | integer | NOT NULL |
| reference | varchar(100) | NOT NULL |
| motif | varchar(255) | NOT NULL |
| created_at | timestamptz | NOT NULL |

> Pas de `updated_at`. Idéalement : role DB sans UPDATE/DELETE sur la table + trigger `BEFORE UPDATE OR DELETE → RAISE`.

### `reviews`
| Colonne | Type | Contraintes |
|---|---|---|
| id | bigint | PK |
| mission_id | bigint | FK → missions.id, UNIQUE |
| auteur_id | bigint | FK → users.id |
| note | smallint | CHECK (note BETWEEN 1 AND 5) |
| commentaire | text | NULL |
| created_at | timestamptz | |

## Clés étrangères — résumé

```
users 1─* user_documents, otps, requests(client), offers(intervenant),
      missions(client & intervenant), mission_steps(auteur), messages(auteur),
      alerts, reviews
requests 1─* offers ; requests 1─0/1 missions ; offers 1─1 missions(offer_id)
missions 1─* mission_steps, messages, alerts, reviews ; missions 1─0/1 payments
payments 1─* payment_entries
```

## Points d'attention pour J2 (migrations)

1. `requests.details` en `jsonb` + validation Form Request par `type` (pas de colonnes typées en base — décision ADR).
2. Index partiel unique sur `offers(request_id) WHERE statut='acceptee'` et `UNIQUE` sur `missions.request_id`, `payments.mission_id`, `reviews.mission_id`.
3. `enum` → `varchar` + `CHECK` (plus portable que le type enum natif PG ; Laravel n'en a pas besoin).
4. `payment_entries` : prévoir dès J2 le trigger ou la policy « pas d'update/delete ».
5. Pas de `phone`/`email` exposé : la sérialisation se fera via API Resources — le MLD garantit juste que l'email n'est stocké qu'une fois, chez `users`.
