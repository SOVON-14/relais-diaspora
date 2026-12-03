# Processus de modelisation MCD → MLD — Relais Diaspora

Document pedagogique : comment nous sommes passes des besoins du cahier des charges au schema de base de donnees, etape par etape, avec la methode Merise.

---

## 0. Les trois niveaux de Merise

| Niveau | Nom | Question a laquelle il repond | Livrable |
|---|---|---|---|
| Conceptuel | MCD | « Quelles informations et quelles relations le metier gere-t-il ? » | Entites, associations, cardinalites |
| Logique | MLD | « Comment ces concepts deviennent-ils des tables ? » | Tables, cles primaires/etrangeres |
| Physique | MPD | « Comment PostgreSQL les implemente-t-il ? » | Types, index, contraintes SQL |

Regle d'or : **on ne descend jamais d'un niveau sans avoir stabilise le precedent**. Un MLD coherent suppose un MCD valide.

---

## 1. etape 1 — Analyser les besoins (avant tout dessin)

On part du cahier des charges, pas d'une idee de tables. Chaque module fonctionnel dit quelles **donnees** il manipule :

| Module CDC | Donnees que le module exige |
|---|---|
| F1 Comptes | identites, rôles (client/intervenant/responsable/admin), statuts, codes OTP, pieces jointes |
| F2–F5 Demandes | un objet « demande » unique + quelques champs qui changent selon le type (course, service, maison, construction) |
| F6 Offres | prix, delai, message d'un intervenant en reponse a une demande ; un seul choix par le client |
| F7–F8 Suivi & remise | etapes horodatees avec photos, code de remise a usage unique |
| F9–F10 Chat & detection | messages rattaches a une mission, traces de detection, alertes pour le responsable |
| F12 Paiement | montant, machine a etats, journal d'ecritures |
| F13 Back-office | validations de comptes, file d'alertes, litiges |

**Ce qu'on en deduit** : les donnees tournent autour de 4 questions — *qui* (utilisateurs), *quoi* (demandes → offres → missions), *quand/comment* (etapes, messages), *combien* (paiement, ecritures). Les alertes et avis sont des satellites de ces objets.

**Pieges a ecarter des cette etape** :
- Le CDC interdit d'exposer les contacts → **aucune entite « contact »** ; l'email vit dans `users` mais n'est jamais serialise vers un tiers.
- « Un seul moteur de demandes avec quatre types » → on cherche une entite `DEMANDE` unique avec un discriminant `type`, pas quatre tables.
- Le paiement est simule mais doit être **traçable** → il faut un journal immuable, pas juste un champ « paye ».

---

## 2. etape 2 — Recenser les regles de gestion (RG)

Avant de dessiner, on ecrit ce que le metier impose. Exemples tires du CDC et du projet :

- **RG2** : une demande passe a « attribuee » quand une offre est acceptee ; les autres offres sont refusees *dans la même transaction*.
- **RG3** : une mission n'existe que si une offre est acceptee ; une demande ne produit qu'**une** mission.
- **RG7** : tout texte (message, description, commentaire, avis) passe le detecteur de contacts avant diffusion ; sinon masquage + alerte.
- **RG9** : le paiement suit 6 etats et ne se clôt qu'apres double confirmation.
- **RG11** : les montants sont des entiers FCFA ; le journal d'ecritures est append-only.

Ces regles determinent ensuite les **cardinalites** et les **contraintes** : par exemple RG3 impose `UNIQUE` sur `missions.request_id` et `missions.offer_id`.

---

## 3. etape 3 — Construire le MCD

### 3.1 Methode appliquee

1. **Reperer les « choses »** qui ont une existence propre et des attributs : UTILISATEUR, DEMANDE, DOCUMENT, OTP, ALERTE, ECRITURE.
2. **Reperer les relations** entre elles. Quand une relation porte des attributs propres (prix, delai, statut…), elle devient une **association porteuse** — au MLD ce sera une table.
3. **Fixer les cardinalites** en se demandant : « combien de X pour un Y ? »
4. **Choisir les identifiants** : chaque entite a un `#id` technique (le metier n'a pas d'identifiant naturel fiable — l'email n'est pas un bon identifiant car il peut changer).

### 3.2 Exemple detaille : la demande et ses offres

- Un **client** cree **plusieurs** demandes → UTILISATEUR—DEMANDE : (1,1) — (1,N), rôle « cree ».
- Une demande **reçoit** **plusieurs** offres ; une offre vient d'**un** intervenant → DEMANDE—OFFRE—UTILISATEUR : (1,1) — (0,N) — (1,1).
- OFFRE porte `prix`, `delai`, `message`, `statut` → c'est une **association porteuse**, pas une simple fleche.
- Le client accepte **au plus une** offre → OFFRE—MISSION : (1,1) — (0,1).

### 3.3 Choix structurants du MCD

| Choix | Justification |
|---|---|
| Un seul UTILISATEUR pour les 4 rôles | Un même compte peut cumuler client et intervenant ; le `role` + les associations portent les cas d'usage. evite de dupliquer les identites. |
| DEMANDE unique + `details` jsonb | Le CDC impose « un seul moteur » ; les champs propres a chaque type sont valides par type côte API. Alternative 1CN (4 tables filles) documentee en ADR. |
| MISSION comme association porteuse | Elle materialise l'acceptation ; le chat, les etapes, le paiement et l'avis se rattachent a elle (et non a la demande) car ils n'existent qu'apres acceptation. |
| ECRITURE comme entite a part | Le journal de paiement doit être append-only ; on le separe pour appliquer des droits DB differents (pas d'UPDATE/DELETE). |
| ALERTE avec cibles optionnelles | Une alerte peut concerner un message, une mission, ou juste un utilisateur — d'où des FK nullable. |

### 3.4 Cardinalites verifiees

- DOCUMENT : un utilisateur a 0..n pieces → (1,1)—(0,N).
- OTP : un utilisateur a 0..n codes, un code peut exister avant le compte → (0,1)—(0,N), `user_id` nullable.
- MESSAGE/ETAPE : une mission a 0..n messages et 1..n etapes ; chaque message/etape a un auteur → associations porteuses MISSION—UTILISATEUR.
- AVIS : une mission a au plus un avis, redige par le client → (1,1)—(0,1) des deux côtes.
- PAIEMENT : une mission a au plus un paiement → (1,1)—(0,1).

---

## 4. etape 4 — Passer du MCD au MLD (regles de transformation)

C'est la partie la plus mecanique. Les regles Merise appliquees :

| Construction MCD | Regle de transformation | Resultat |
|---|---|---|
| Entite | → table | `UTILISATEUR` → `users` |
| Association (1,1)—(1,N) | → cle etrangere côte (N) | `requests.client_id → users.id` |
| Association porteuse (1,1)—(0,N) | → table avec FK des deux côtes | `offers(request_id, intervenant_id)` |
| Association (1,1)—(0,1) | → table avec 2 FK + contrainte d'unicite | `missions(offer_id UNIQUE, request_id UNIQUE)` |
| Relation plusieurs-a-plusieurs | → table associative | *aucune pure N-N dans ce modele* — MESSAGE/ETAPE/AVIS sont deja des associations porteuses, donc des tables directement |
| Attribut multivalue / variable | → JSONB isole | `requests.details` |

### Pourquoi pas de table associative « en plus » ?

En MERISE classique, une relation N-N devient une table associative. Ici, MESSAGE, ETAPE, AVIS et OFFRE **sont deja** des associations porteuses : elles portent leurs propres attributs (contenu, type, note, prix). La transformation donne directement la table — pas d'etape intermediaire.

### Choix de nommage

- Tables au **pluriel** anglais (`users`, `requests`, `offers`) — convention Laravel.
- Colonnes au **singulier** snake_case.
- `id` = `bigint GENERATED ALWAYS AS IDENTITY` partout.
- enumerations → `varchar` + `CHECK` plutôt que type `enum` natif : plus portable, les valeurs sont visibles dans le schema.

---

## 5. etape 5 — Verifier la normalisation (1FN → 3FN)

| Forme | Regle | Application au projet |
|---|---|---|
| **1FN** | Atomes : chaque case = une seule valeur | `details` est le seul non-atomique → isole dans une colonne `jsonb` dediee, valide par schema applicatif. Exception assumee (ADR). |
| **2FN** | Pas de dependance a une partie de la cle composee | Toutes les tables ont une PK `id` seule → 2FN automatique. |
| **3FN** | Aucun attribut ne depend d'un autre attribut non-cle | Verifie : `missions` ne duplique ni client ni intervenant (on les joint via `offers`/`requests`) ; `alerts.extrait` est une copie masquee *volontaire* (archive si le message est purge) ; `payments.montant` fige le prix de l'offre acceptee — redondance **assumee** pour la traçabilite comptable, pas une anomalie. |

**Integrite referentielle** : FK sur toutes les relations ; `ON DELETE CASCADE` uniquement sur les donnees de mission (steps, messages) et documents ; `SET NULL` sur les cibles optionnelles d'`alerts` ; `RESTRICT` ailleurs.

---

## 6. etape 6 — La checklist de verification finale

| Verification | Comment on l'a faite |
|---|---|
| Chaque fonctionnalite a sa structure ? | Revue module par module (F1→F16) : chacun a au moins une table ou un champ |
| Cardinalites coherentes ? | Revues une par une ; la « une seule offre acceptee » est garantie par index unique partiel + transaction |
| Pas de redondance inutile ? | `missions` ne copie pas client/intervenant ; `payments.montant` justifie |
| Dependances fonctionnelles ? | 3FN verifiee attribut par attribut |
| PK/FK completes ? | Diagramme MLD : chaque table a `id` PK, chaque relation a sa FK |
| Contraintes metier ? | CHECK sur enumerations, UNIQUE sur idempotence/cles metier, append-only sur `payment_entries` |

---

## 7. Les erreurs qu'on a evitees

1. **Modeliser les contacts** : le reflexe aurait ete une table `contacts` ou un champ `phone` — rejete, le CDC l'interdit et l'email reste côte `users` jamais expose.
2. **Quatre tables de demandes** : aurait ete plus « propre » en 1FN absolue mais contredit le CDC (« un seul moteur ») et multiplie les endpoints.
3. **Chat rattache a la demande** : impossible — le chat n'existe qu'apres acceptation → rattache a `missions`.
4. **Suppression de `payment_entries`** : tentation de faire un simple champ `statut` — rejete, le CDC exige un journal immuable et l'idempotence.
5. **Enum PostgreSQL natif** : tentation du type `enum` — remplace par `varchar`+`CHECK` pour la lisibilite du schema et la portabilite.

---

*Document lie : `Relais-Diaspora-MCD-MLD.docx` (reference complete), diagrammes dans `diagrams/`, sources `sources/*.puml`.*
