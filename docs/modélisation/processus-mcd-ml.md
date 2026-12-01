# Processus de modélisation MCD → MLD — Relais Diaspora

Document pédagogique : comment nous sommes passés des besoins du cahier des charges au schéma de base de données, étape par étape, avec la méthode Merise.

---

## 0. Les trois niveaux de Merise

| Niveau | Nom | Question à laquelle il répond | Livrable |
|---|---|---|---|
| Conceptuel | MCD | « Quelles informations et quelles relations le métier gère-t-il ? » | Entités, associations, cardinalités |
| Logique | MLD | « Comment ces concepts deviennent-ils des tables ? » | Tables, clés primaires/étrangères |
| Physique | MPD | « Comment PostgreSQL les implémente-t-il ? » | Types, index, contraintes SQL |

Règle d'or : **on ne descend jamais d'un niveau sans avoir stabilisé le précédent**. Un MLD cohérent suppose un MCD validé.

---

## 1. Étape 1 — Analyser les besoins (avant tout dessin)

On part du cahier des charges, pas d'une idée de tables. Chaque module fonctionnel dit quelles **données** il manipule :

| Module CDC | Données que le module exige |
|---|---|
| F1 Comptes | identités, rôles (client/intervenant/responsable/admin), statuts, codes OTP, pièces jointes |
| F2–F5 Demandes | un objet « demande » unique + quelques champs qui changent selon le type (course, service, maison, construction) |
| F6 Offres | prix, délai, message d'un intervenant en réponse à une demande ; un seul choix par le client |
| F7–F8 Suivi & remise | étapes horodatées avec photos, code de remise à usage unique |
| F9–F10 Chat & détection | messages rattachés à une mission, traces de détection, alertes pour le responsable |
| F12 Paiement | montant, machine à états, journal d'écritures |
| F13 Back-office | validations de comptes, file d'alertes, litiges |

**Ce qu'on en déduit** : les données tournent autour de 4 questions — *qui* (utilisateurs), *quoi* (demandes → offres → missions), *quand/comment* (étapes, messages), *combien* (paiement, écritures). Les alertes et avis sont des satellites de ces objets.

**Pièges à écarter dès cette étape** :
- Le CDC interdit d'exposer les contacts → **aucune entité « contact »** ; l'email vit dans `users` mais n'est jamais sérialisé vers un tiers.
- « Un seul moteur de demandes avec quatre types » → on cherche une entité `DEMANDE` unique avec un discriminant `type`, pas quatre tables.
- Le paiement est simulé mais doit être **traçable** → il faut un journal immuable, pas juste un champ « payé ».

---

## 2. Étape 2 — Recenser les règles de gestion (RG)

Avant de dessiner, on écrit ce que le métier impose. Exemples tirés du CDC et du projet :

- **RG2** : une demande passe à « attribuée » quand une offre est acceptée ; les autres offres sont refusées *dans la même transaction*.
- **RG3** : une mission n'existe que si une offre est acceptée ; une demande ne produit qu'**une** mission.
- **RG7** : tout texte (message, description, commentaire, avis) passe le détecteur de contacts avant diffusion ; sinon masquage + alerte.
- **RG9** : le paiement suit 6 états et ne se clôt qu'après double confirmation.
- **RG11** : les montants sont des entiers FCFA ; le journal d'écritures est append-only.

Ces règles déterminent ensuite les **cardinalités** et les **contraintes** : par exemple RG3 impose `UNIQUE` sur `missions.request_id` et `missions.offer_id`.

---

## 3. Étape 3 — Construire le MCD

### 3.1 Méthode appliquée

1. **Repérer les « choses »** qui ont une existence propre et des attributs : UTILISATEUR, DEMANDE, DOCUMENT, OTP, ALERTE, ECRITURE.
2. **Repérer les relations** entre elles. Quand une relation porte des attributs propres (prix, délai, statut…), elle devient une **association porteuse** — au MLD ce sera une table.
3. **Fixer les cardinalités** en se demandant : « combien de X pour un Y ? »
4. **Choisir les identifiants** : chaque entité a un `#id` technique (le métier n'a pas d'identifiant naturel fiable — l'email n'est pas un bon identifiant car il peut changer).

### 3.2 Exemple détaillé : la demande et ses offres

- Un **client** crée **plusieurs** demandes → UTILISATEUR—DEMANDE : (1,1) — (1,N), rôle « crée ».
- Une demande **reçoit** **plusieurs** offres ; une offre vient d'**un** intervenant → DEMANDE—OFFRE—UTILISATEUR : (1,1) — (0,N) — (1,1).
- OFFRE porte `prix`, `delai`, `message`, `statut` → c'est une **association porteuse**, pas une simple flèche.
- Le client accepte **au plus une** offre → OFFRE—MISSION : (1,1) — (0,1).

### 3.3 Choix structurants du MCD

| Choix | Justification |
|---|---|
| Un seul UTILISATEUR pour les 4 rôles | Un même compte peut cumuler client et intervenant ; le `role` + les associations portent les cas d'usage. Évite de dupliquer les identités. |
| DEMANDE unique + `details` jsonb | Le CDC impose « un seul moteur » ; les champs propres à chaque type sont validés par type côté API. Alternative 1CN (4 tables filles) documentée en ADR. |
| MISSION comme association porteuse | Elle matérialise l'acceptation ; le chat, les étapes, le paiement et l'avis se rattachent à elle (et non à la demande) car ils n'existent qu'après acceptation. |
| ECRITURE comme entité à part | Le journal de paiement doit être append-only ; on le sépare pour appliquer des droits DB différents (pas d'UPDATE/DELETE). |
| ALERTE avec cibles optionnelles | Une alerte peut concerner un message, une mission, ou juste un utilisateur — d'où des FK nullable. |

### 3.4 Cardinalités vérifiées

- DOCUMENT : un utilisateur a 0..n pièces → (1,1)—(0,N).
- OTP : un utilisateur a 0..n codes, un code peut exister avant le compte → (0,1)—(0,N), `user_id` nullable.
- MESSAGE/ETAPE : une mission a 0..n messages et 1..n étapes ; chaque message/étape a un auteur → associations porteuses MISSION—UTILISATEUR.
- AVIS : une mission a au plus un avis, rédigé par le client → (1,1)—(0,1) des deux côtés.
- PAIEMENT : une mission a au plus un paiement → (1,1)—(0,1).

---

## 4. Étape 4 — Passer du MCD au MLD (règles de transformation)

C'est la partie la plus mécanique. Les règles Merise appliquées :

| Construction MCD | Règle de transformation | Résultat |
|---|---|---|
| Entité | → table | `UTILISATEUR` → `users` |
| Association (1,1)—(1,N) | → clé étrangère côté (N) | `requests.client_id → users.id` |
| Association porteuse (1,1)—(0,N) | → table avec FK des deux côtés | `offers(request_id, intervenant_id)` |
| Association (1,1)—(0,1) | → table avec 2 FK + contrainte d'unicité | `missions(offer_id UNIQUE, request_id UNIQUE)` |
| Relation plusieurs-à-plusieurs | → table associative | *aucune pure N-N dans ce modèle* — MESSAGE/ETAPE/AVIS sont déjà des associations porteuses, donc des tables directement |
| Attribut multivalué / variable | → JSONB isolé | `requests.details` |

### Pourquoi pas de table associative « en plus » ?

En MERISE classique, une relation N-N devient une table associative. Ici, MESSAGE, ETAPE, AVIS et OFFRE **sont déjà** des associations porteuses : elles portent leurs propres attributs (contenu, type, note, prix). La transformation donne directement la table — pas d'étape intermédiaire.

### Choix de nommage

- Tables au **pluriel** anglais (`users`, `requests`, `offers`) — convention Laravel.
- Colonnes au **singulier** snake_case.
- `id` = `bigint GENERATED ALWAYS AS IDENTITY` partout.
- Énumérations → `varchar` + `CHECK` plutôt que type `enum` natif : plus portable, les valeurs sont visibles dans le schéma.

---

## 5. Étape 5 — Vérifier la normalisation (1FN → 3FN)

| Forme | Règle | Application au projet |
|---|---|---|
| **1FN** | Atomes : chaque case = une seule valeur | `details` est le seul non-atomique → isolé dans une colonne `jsonb` dédiée, validé par schéma applicatif. Exception assumée (ADR). |
| **2FN** | Pas de dépendance à une partie de la clé composée | Toutes les tables ont une PK `id` seule → 2FN automatique. |
| **3FN** | Aucun attribut ne dépend d'un autre attribut non-clé | Vérifié : `missions` ne duplique ni client ni intervenant (on les joint via `offers`/`requests`) ; `alerts.extrait` est une copie masquée *volontaire* (archive si le message est purgé) ; `payments.montant` fige le prix de l'offre acceptée — redondance **assumée** pour la traçabilité comptable, pas une anomalie. |

**Intégrité référentielle** : FK sur toutes les relations ; `ON DELETE CASCADE` uniquement sur les données de mission (steps, messages) et documents ; `SET NULL` sur les cibles optionnelles d'`alerts` ; `RESTRICT` ailleurs.

---

## 6. Étape 6 — La checklist de vérification finale

| Vérification | Comment on l'a faite |
|---|---|
| Chaque fonctionnalité a sa structure ? | Revue module par module (F1→F16) : chacun a au moins une table ou un champ |
| Cardinalités cohérentes ? | Revues une par une ; la « une seule offre acceptée » est garantie par index unique partiel + transaction |
| Pas de redondance inutile ? | `missions` ne copie pas client/intervenant ; `payments.montant` justifié |
| Dépendances fonctionnelles ? | 3FN vérifiée attribut par attribut |
| PK/FK complètes ? | Diagramme MLD : chaque table a `id` PK, chaque relation a sa FK |
| Contraintes métier ? | CHECK sur énumérations, UNIQUE sur idempotence/clés métier, append-only sur `payment_entries` |

---

## 7. Les erreurs qu'on a évitées

1. **Modéliser les contacts** : le réflexe aurait été une table `contacts` ou un champ `phone` — rejeté, le CDC l'interdit et l'email reste côté `users` jamais exposé.
2. **Quatre tables de demandes** : aurait été plus « propre » en 1FN absolue mais contredit le CDC (« un seul moteur ») et multiplie les endpoints.
3. **Chat rattaché à la demande** : impossible — le chat n'existe qu'après acceptation → rattaché à `missions`.
4. **Suppression de `payment_entries`** : tentation de faire un simple champ `statut` — rejeté, le CDC exige un journal immuable et l'idempotence.
5. **Enum PostgreSQL natif** : tentation du type `enum` — remplacé par `varchar`+`CHECK` pour la lisibilité du schéma et la portabilité.

---

*Document lié : `Relais-Diaspora-MCD-MLD.docx` (référence complète), diagrammes dans `diagrams/`, sources `sources/*.puml`.*
