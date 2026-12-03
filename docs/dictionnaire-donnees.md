# Relais Diaspora — Dictionnaire de donnees (J1)

Conventions :
- Montants en **entiers FCFA (XOF)**, jamais en flottant.
- Horodatage `created_at` / `updated_at` sur toute table sauf journal immuable.
- Suppression logique (`deleted_at`) uniquement sur `users` ; le reste est protege.
- `XOF` = unite monetaire, stockee en `integer` (max ~2,1 milliards FCFA, suffisant).

---

## 1. `users` — comptes

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | auto-increment |
| `pseudonyme` | varchar(40) unique | affiche partout, jamais le vrai nom |
| `email` | varchar(255) unique | jamais expose dans l'API vers d'autres users |
| `password_hash` | varchar(255) | bcrypt/argon2 |
| `role` | enum(`client`,`intervenant`,`responsable`,`admin`) | default `client` |
| `statut` | enum(`en_attente`,`valide`,`rejete`,`suspendu`) | intervenant : `en_attente` jusqu'a validation responsable ; client : `valide` direct ; responsable/admin : seed |
| `consentement_le` | timestamp | case a cocher inscription (loi 2019-0148) ; finalite : fonctionnement de la plateforme |
| `langue` | varchar(5) | `fr` par defaut |
| `pays_id` | bigint FK → pays | NULL |
| `ville_id` | bigint FK → villes | NULL |
| `quartier_id` | bigint FK → quartiers | NULL — determine la zone de matching |
| `photo_chemin` | varchar(255) null | avatar, disque prive |
| `deleted_at` | timestamp null | anonymisation RGPD-like sur demande |
| `created_at` / `updated_at` | timestamp | |

> Pas de colonne `telephone` côte client/intervenant : le besoin est *precisement* de ne pas detenir de contacts. Si un numero est necessaire au simulacre OTP, il est saisi a l'inscription mais **chiffre** (`phone_chiffre`, nullable) ou remplace par l'email.

## 2. `user_documents` — pieces jointes des intervenants

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `user_id` | bigint FK → users | cascade delete |
| `type` | enum(`cni`,`justificatif`,`autre`) | |
| `chemin` | varchar(255) | disque prive Laravel, metadonnees EXIF supprimees a l'upload |
| `statut` | enum(`en_attente`,`acceptee`,`refusee`) | traitement par responsable |
| `motif_refus` | text null | visible par l'intervenant |
| `created_at` | timestamp | |

## 2bis. Referentiels geographiques — `pays`, `villes`, `quartiers`

Listes contrôlees (seeders) : un quartier s'ecrit une seule fois, ce qui rend le matching demande ↔ intervenant fiable.

| Table | Colonnes cles | Contraintes |
|---|---|---|
| `pays` | `iso_code` varchar(2), `nom` varchar(80) | `iso_code` et `nom` uniques |
| `villes` | `pays_id` FK, `nom` varchar(100) | `UNIQUE(pays_id, nom)` |
| `quartiers` | `ville_id` FK, `nom` varchar(100) | `UNIQUE(ville_id, nom)` |

Consommation : `users.pays_id/ville_id/quartier_id` (profil) et `requests.quartier_id` (zone de la mission). Endpoint `GET /locations?type=pays|ville|quartier&parent_id=` pour les listes dependantes du front.

## 3. `requests` — le moteur unique (course, service, maison, construction)

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `client_id` | bigint FK → users | role = client |
| `type` | enum(`course`,`service`,`maison`,`construction`) | |
| `titre` | varchar(140) | |
| `description` | text | **passee au detecteur de contacts** |
| `lieu` | varchar(255) | libelle affiche (ville / quartier) |
| `quartier_id` | bigint FK → quartiers | NULL, indexe — matching par zone |
| `budget_plafond` | integer | FCFA, obligatoire sauf `maison` (loyer/mensualite → `budget_plafond` nullable, cf. `details`) |
| `delai_souhaite` | varchar(100) null | ex. « sous 48 h », « avant le 15/12 » |
| `statut` | enum(`brouillon`,`publiee`,`attribuee`,`en_cours`,`cloturee`,`annulee`) | transitions contrôlees serveur |
| `details` | jsonb | champs specifiques au type (voir §3.1) |
| `created_at` / `updated_at` | timestamp | |

### 3.1 `details` (jsonb) par type

| Type | Cles attendues |
|---|---|
| `course` | `articles` : liste `{nom, quantite}`, `recu_achat` : bool |
| `service` | `categorie` : enum(`menage`,`bricolage`,`informatique`,`autre`), `rendez_vous_le` : date, `adresse_intervention` : varchar |
| `maison` | `periode_debut` / `periode_fin` : date, `frequence_visite` : varchar, `adresse` : varchar (**visible uniquement apres acceptation d'une offre**) |
| `construction` | `chantier` : varchar, `devis_requis` : bool, `budget_prevu` : integer |

Validation : Form Request Laravel par type (regles `required_if:type,...`).

## 4. `offers` — propositions des intervenants

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `request_id` | bigint FK → requests | index |
| `intervenant_id` | bigint FK → users | role = intervenant, statut = valide |
| `prix` | integer | FCFA, > 0, ≤ `budget_plafond` si renseigne |
| `delai` | varchar(100) | |
| `message` | text null | **detecteur de contacts** |
| `statut` | enum(`proposee`,`acceptee`,`refusee`,`retiree`,`expiree`) | une seule `acceptee` par request (contrainte + transaction) |
| `created_at` / `updated_at` | timestamp | |

## 5. `missions` — execution apres acceptation d'une offre

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `request_id` | bigint FK → requests unique | 1 request acceptee = 1 mission |
| `offer_id` | bigint FK → offers | l'offre acceptee |
| `client_id` | bigint FK → users | denormalise pour les policies |
| `intervenant_id` | bigint FK → users | idem |
| `statut` | enum(`attribuee`,`en_cours`,`preuve_deposee`,`en_route`,`livree`,`confirmee`,`litige`,`annulee`) | machine a etats serveur |
| `code_remise_hash` | varchar(255) | OTP 6 chiffres hache, usage unique, expiration 48 h |
| `adresse_visible_le` | timestamp null | pour `maison` : adresse debloquee a l'acceptation |
| `created_at` / `updated_at` / `cloturee_at` | timestamp | |

## 6. `mission_steps` — etapes et preuves horodatees

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `mission_id` | bigint FK → missions | index |
| `auteur_id` | bigint FK → users | client ou intervenant |
| `type` | enum(`depart`,`etape`,`preuve`,`compte_rendu`,`litige`) | |
| `commentaire` | text null | **detecteur de contacts** |
| `chemin_photo` | varchar(255) null | disque prive, EXIF supprimees, horodatage serveur (`taken_at` = created_at, jamais celui de l'appareil) |
| `position` | smallint | ordre d'affichage |
| `created_at` | timestamp | **pas d'updated_at** : une preuve ne se modifie pas |

## 7. `messages` — chat rattache a la mission

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `mission_id` | bigint FK → missions | index |
| `auteur_id` | bigint FK → users | |
| `contenu` | text | **toujours passe au detecteur avant diffusion** |
| `contenu_affiche` | text | version masquee si detection (ex. `***`) |
| `flag_contact` | boolean | true si masque → alimente `alerts` |
| `created_at` | timestamp | pas d'update ni de delete (journal) |

> Le chat transite par l'API REST (le WAF/ModSecurity n'inspecte pas le WebSocket ; Reverb ne sert qu'a notifier « nouveau message », le contenu est re-fetche via `/messages` filtre).

## 8. `alerts` — alertes pour le responsable

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `type` | enum(`contact_coordonnees`,`contact_responsable`,`contournement`,`recidive`,`litige`) | |
| `user_id` | bigint FK → users | auteur du contenu |
| `mission_id` | bigint FK → missions null | |
| `message_id` | bigint FK → messages null | |
| `extrait` | varchar(140) | extrait du texte **masque** (jamais le contenu brut en clair si flag) |
| `score` | numeric(4,3) | score du detecteur |
| `statut` | enum(`nouvelle`,`en_cours`,`traitee`) | |
| `decision` | text null | action du responsable (restriction, avertissement) |
| `created_at` / `traitee_at` | timestamp | |

## 9. `payments` — paiement simule a double confirmation

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `mission_id` | bigint FK → missions unique | 1 paiement par mission |
| `montant` | integer | FCFA = prix de l'offre acceptee |
| `statut` | enum(`initie`,`attente_fonds`,`sequestre`,`versement_envoye`,`attente_confirmation`,`cloture`,`litige`) | machine a etats serveur, toute transition non prevue → 422 |
| `idempotency_key` | varchar(64) unique | generee par le client, evite le double clic |
| `preuve_remise` | varchar(255) null | reference/horodatage de la remise (code OTP verifie) |
| `created_at` / `updated_at` / `cloturee_at` | timestamp | |

## 10. `payment_entries` — journal d'ecritures **immuable**

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `payment_id` | bigint FK → payments | index |
| `sens` | enum(`debit`,`credit`,`blocage`,`deblocage`) | |
| `montant` | integer | FCFA |
| `reference` | varchar(100) | ex. `PSP-2026-…`, `WEBHOOK-…` |
| `motif` | varchar(255) | ex. « webhook seq_est_success », « confirmation client » |
| `created_at` | timestamp | **aucun update/delete** : REVOKE + append-only (trigger ou absence de routes) |

## 11. `reviews` — avis apres clôture

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `mission_id` | bigint FK → missions unique | |
| `auteur_id` | bigint FK → users | client uniquement |
| `note` | smallint | 1–5 |
| `commentaire` | text null | **detecteur de contacts** |
| `created_at` | timestamp | |

## 12. `otps` — codes simules (inscription, remise)

| Colonne | Type | Regles |
|---|---|---|
| `id` | bigint PK | |
| `user_id` | bigint FK → users null | ou `email` cible si pre-inscription |
| `objet` | enum(`inscription`,`remise`,`paiement`) | |
| `code_hash` | varchar(255) | hache, jamais stocke en clair |
| `expire_le` | timestamp | 10 min inscription, 48 h remise |
| `consomme_le` | timestamp null | usage unique |
| `tentatives` | smallint default 0 | blocage apres 5 |
| `created_at` | timestamp | |

---

## Synthese des volumes

15 tables metier + `personal_access_tokens` (Sanctum) + `jobs`/`failed_jobs`/`cache`/`sessions` (Redis gere cache+files ; tables Laravel pour fallback).

Ordre de creation des migrations : `users` → `user_documents` → `otps` → `requests` → `offers` → `missions` → `mission_steps` → `messages` → `alerts` → `payments` → `payment_entries` → `reviews`.
