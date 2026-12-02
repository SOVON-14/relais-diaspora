# Relais Diaspora — Dictionnaire de données (J1)

Conventions :
- Montants en **entiers FCFA (XOF)**, jamais en flottant.
- Horodatage `created_at` / `updated_at` sur toute table sauf journal immuable.
- Suppression logique (`deleted_at`) uniquement sur `users` ; le reste est protégé.
- `XOF` = unité monétaire, stockée en `integer` (max ~2,1 milliards FCFA, suffisant).

---

## 1. `users` — comptes

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | auto-incrément |
| `pseudonyme` | varchar(40) unique | affiché partout, jamais le vrai nom |
| `email` | varchar(255) unique | jamais exposé dans l'API vers d'autres users |
| `password_hash` | varchar(255) | bcrypt/argon2 |
| `role` | enum(`client`,`intervenant`,`responsable`,`admin`) | default `client` |
| `statut` | enum(`en_attente`,`valide`,`rejete`,`suspendu`) | intervenant : `en_attente` jusqu'à validation responsable ; client : `valide` direct ; responsable/admin : seed |
| `consentement_le` | timestamp | case à cocher inscription (loi 2019-0148) ; finalité : fonctionnement de la plateforme |
| `langue` | varchar(5) | `fr` par défaut |
| `pays_id` | bigint FK → pays | NULL |
| `ville_id` | bigint FK → villes | NULL |
| `quartier_id` | bigint FK → quartiers | NULL — détermine la zone de matching |
| `photo_chemin` | varchar(255) null | avatar, disque privé |
| `deleted_at` | timestamp null | anonymisation RGPD-like sur demande |
| `created_at` / `updated_at` | timestamp | |

> Pas de colonne `telephone` côté client/intervenant : le besoin est *précisément* de ne pas détenir de contacts. Si un numéro est nécessaire au simulacre OTP, il est saisi à l'inscription mais **chiffré** (`phone_chiffre`, nullable) ou remplacé par l'email.

## 2. `user_documents` — pièces jointes des intervenants

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `user_id` | bigint FK → users | cascade delete |
| `type` | enum(`cni`,`justificatif`,`autre`) | |
| `chemin` | varchar(255) | disque privé Laravel, métadonnées EXIF supprimées à l'upload |
| `statut` | enum(`en_attente`,`acceptee`,`refusee`) | traitement par responsable |
| `motif_refus` | text null | visible par l'intervenant |
| `created_at` | timestamp | |

## 2bis. Référentiels géographiques — `pays`, `villes`, `quartiers`

Listes contrôlées (seeders) : un quartier s'écrit une seule fois, ce qui rend le matching demande ↔ intervenant fiable.

| Table | Colonnes clés | Contraintes |
|---|---|---|
| `pays` | `iso_code` varchar(2), `nom` varchar(80) | `iso_code` et `nom` uniques |
| `villes` | `pays_id` FK, `nom` varchar(100) | `UNIQUE(pays_id, nom)` |
| `quartiers` | `ville_id` FK, `nom` varchar(100) | `UNIQUE(ville_id, nom)` |

Consommation : `users.pays_id/ville_id/quartier_id` (profil) et `requests.quartier_id` (zone de la mission). Endpoint `GET /locations?type=pays|ville|quartier&parent_id=` pour les listes dépendantes du front.

## 3. `requests` — le moteur unique (course, service, maison, construction)

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `client_id` | bigint FK → users | role = client |
| `type` | enum(`course`,`service`,`maison`,`construction`) | |
| `titre` | varchar(140) | |
| `description` | text | **passée au détecteur de contacts** |
| `lieu` | varchar(255) | libellé affiché (ville / quartier) |
| `quartier_id` | bigint FK → quartiers | NULL, indexé — matching par zone |
| `budget_plafond` | integer | FCFA, obligatoire sauf `maison` (loyer/mensualité → `budget_plafond` nullable, cf. `details`) |
| `delai_souhaite` | varchar(100) null | ex. « sous 48 h », « avant le 15/12 » |
| `statut` | enum(`brouillon`,`publiee`,`attribuee`,`en_cours`,`cloturee`,`annulee`) | transitions contrôlées serveur |
| `details` | jsonb | champs spécifiques au type (voir §3.1) |
| `created_at` / `updated_at` | timestamp | |

### 3.1 `details` (jsonb) par type

| Type | Clés attendues |
|---|---|
| `course` | `articles` : liste `{nom, quantite}`, `recu_achat` : bool |
| `service` | `categorie` : enum(`menage`,`bricolage`,`informatique`,`autre`), `rendez_vous_le` : date, `adresse_intervention` : varchar |
| `maison` | `periode_debut` / `periode_fin` : date, `frequence_visite` : varchar, `adresse` : varchar (**visible uniquement après acceptation d'une offre**) |
| `construction` | `chantier` : varchar, `devis_requis` : bool, `budget_prevu` : integer |

Validation : Form Request Laravel par type (règles `required_if:type,...`).

## 4. `offers` — propositions des intervenants

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `request_id` | bigint FK → requests | index |
| `intervenant_id` | bigint FK → users | role = intervenant, statut = valide |
| `prix` | integer | FCFA, > 0, ≤ `budget_plafond` si renseigné |
| `delai` | varchar(100) | |
| `message` | text null | **détecteur de contacts** |
| `statut` | enum(`proposee`,`acceptee`,`refusee`,`retiree`,`expiree`) | une seule `acceptee` par request (contrainte + transaction) |
| `created_at` / `updated_at` | timestamp | |

## 5. `missions` — exécution après acceptation d'une offre

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `request_id` | bigint FK → requests unique | 1 request acceptée = 1 mission |
| `offer_id` | bigint FK → offers | l'offre acceptée |
| `client_id` | bigint FK → users | dénormalisé pour les policies |
| `intervenant_id` | bigint FK → users | idem |
| `statut` | enum(`attribuee`,`en_cours`,`preuve_deposee`,`en_route`,`livree`,`confirmee`,`litige`,`annulee`) | machine à états serveur |
| `code_remise_hash` | varchar(255) | OTP 6 chiffres haché, usage unique, expiration 48 h |
| `adresse_visible_le` | timestamp null | pour `maison` : adresse débloquée à l'acceptation |
| `created_at` / `updated_at` / `cloturee_at` | timestamp | |

## 6. `mission_steps` — étapes et preuves horodatées

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `mission_id` | bigint FK → missions | index |
| `auteur_id` | bigint FK → users | client ou intervenant |
| `type` | enum(`depart`,`etape`,`preuve`,`compte_rendu`,`litige`) | |
| `commentaire` | text null | **détecteur de contacts** |
| `chemin_photo` | varchar(255) null | disque privé, EXIF supprimées, horodatage serveur (`taken_at` = created_at, jamais celui de l'appareil) |
| `position` | smallint | ordre d'affichage |
| `created_at` | timestamp | **pas d'updated_at** : une preuve ne se modifie pas |

## 7. `messages` — chat rattaché à la mission

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `mission_id` | bigint FK → missions | index |
| `auteur_id` | bigint FK → users | |
| `contenu` | text | **toujours passé au détecteur avant diffusion** |
| `contenu_affiche` | text | version masquée si détection (ex. `***`) |
| `flag_contact` | boolean | true si masqué → alimente `alerts` |
| `created_at` | timestamp | pas d'update ni de delete (journal) |

> Le chat transite par l'API REST (le WAF/ModSecurity n'inspecte pas le WebSocket ; Reverb ne sert qu'à notifier « nouveau message », le contenu est re-fetché via `/messages` filtré).

## 8. `alerts` — alertes pour le responsable

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `type` | enum(`contact_coordonnees`,`contact_responsable`,`contournement`,`recidive`,`litige`) | |
| `user_id` | bigint FK → users | auteur du contenu |
| `mission_id` | bigint FK → missions null | |
| `message_id` | bigint FK → messages null | |
| `extrait` | varchar(140) | extrait du texte **masqué** (jamais le contenu brut en clair si flag) |
| `score` | numeric(4,3) | score du détecteur |
| `statut` | enum(`nouvelle`,`en_cours`,`traitee`) | |
| `decision` | text null | action du responsable (restriction, avertissement) |
| `created_at` / `traitee_at` | timestamp | |

## 9. `payments` — paiement simulé à double confirmation

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `mission_id` | bigint FK → missions unique | 1 paiement par mission |
| `montant` | integer | FCFA = prix de l'offre acceptée |
| `statut` | enum(`initie`,`attente_fonds`,`sequestre`,`versement_envoye`,`attente_confirmation`,`cloture`,`litige`) | machine à états serveur, toute transition non prévue → 422 |
| `idempotency_key` | varchar(64) unique | générée par le client, évite le double clic |
| `preuve_remise` | varchar(255) null | référence/horodatage de la remise (code OTP vérifié) |
| `created_at` / `updated_at` / `cloturee_at` | timestamp | |

## 10. `payment_entries` — journal d'écritures **immuable**

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `payment_id` | bigint FK → payments | index |
| `sens` | enum(`debit`,`credit`,`blocage`,`deblocage`) | |
| `montant` | integer | FCFA |
| `reference` | varchar(100) | ex. `PSP-2026-…`, `WEBHOOK-…` |
| `motif` | varchar(255) | ex. « webhook seq_est_success », « confirmation client » |
| `created_at` | timestamp | **aucun update/delete** : REVOKE + append-only (trigger ou absence de routes) |

## 11. `reviews` — avis après clôture

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `mission_id` | bigint FK → missions unique | |
| `auteur_id` | bigint FK → users | client uniquement |
| `note` | smallint | 1–5 |
| `commentaire` | text null | **détecteur de contacts** |
| `created_at` | timestamp | |

## 12. `otps` — codes simulés (inscription, remise)

| Colonne | Type | Règles |
|---|---|---|
| `id` | bigint PK | |
| `user_id` | bigint FK → users null | ou `email` cible si pré-inscription |
| `objet` | enum(`inscription`,`remise`,`paiement`) | |
| `code_hash` | varchar(255) | haché, jamais stocké en clair |
| `expire_le` | timestamp | 10 min inscription, 48 h remise |
| `consomme_le` | timestamp null | usage unique |
| `tentatives` | smallint default 0 | blocage après 5 |
| `created_at` | timestamp | |

---

## Synthèse des volumes

15 tables métier + `personal_access_tokens` (Sanctum) + `jobs`/`failed_jobs`/`cache`/`sessions` (Redis gère cache+files ; tables Laravel pour fallback).

Ordre de création des migrations : `users` → `user_documents` → `otps` → `requests` → `offers` → `missions` → `mission_steps` → `messages` → `alerts` → `payments` → `payment_entries` → `reviews`.
