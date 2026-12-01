# Relais Diaspora — MCD (J1)

Entités au sens MERISE : objet + propriétés + relations cardinalisées.
Identifiants techniques : `id` bigint sur chaque entité.

## Entités et propriétés principales

```
UTILISATEUR (0,N)  pseudonyme*, email*, mot_de_passe*, rôle*, statut*,
                   consentement_le, langue
DOCUMENT      (1,1) type, chemin, statut, motif_refus            rattache à UTILISATEUR
DEMANDE       (0,N) type*, titre*, description*, lieu, budget_plafond,
                   delai_souhaite, statut*, details(JSON)        rattache à CLIENT(=UTILISATEUR)
OFFRE         (0,N) prix*, delai, message, statut*               rattache à DEMANDE + INTERVENANT
MISSION       (0,N) statut*, code_remise, adresse_visible_le     rattache à DEMANDE,
                                                            OFFER, CLIENT, INTERVENANT
ETAPE         (0,N) type*, commentaire, chemin_photo, position, created_at
ETAPE ──auteur──> UTILISATEUR
MESSAGE       (0,N) contenu*, contenu_affiche, flag_contact     rattache à MISSION + UTILISATEUR
ALERTE        (0,N) type*, extrait, score, statut*, decision     → UTILISATEUR, MISSION, MESSAGE
PAIEMENT      (0,N) montant*, statut*, idempotency_key*          rattache à MISSION (unique)
ECRITURE      (0,N) sens*, montant*, reference*, motif           rattache à PAIEMENT (immuable)
AVIS          (0,N) note*, commentaire                           rattache à MISSION (unique) + UTILISATEUR
OTP           (0,N) objet*, code_hash*, expire_le, consomme_le, tentatives
```

## Relations et cardinalités

| Relation | Cardinalité | Contraintes |
|---|---|---|
| UTILISATEUR — DOCUMENT | (1,1) — (0,N) | un user a 0..n documents ; chaque document appartient à un user |
| CLIENT(UTILISATEUR) — DEMANDE | (1,1) — (0,N) | un client publie 0..n demandes |
| DEMANDE — OFFRE | (1,1) — (0,N) | une demande reçoit 0..n offres ; chaque offre répond à 1 demande |
| INTERVENANT(UTILISATEUR) — OFFRE | (1,1) — (0,N) | un intervenant propose 0..n offres |
| DEMANDE — MISSION | (1,1) — (0,1) | une mission naît d'au plus une demande ; une demande ne produit qu'**une** mission (offre acceptée) |
| MISSION — ETAPE | (1,1) — (1,N) | une mission a au moins une étape (création) ; chaque étape appartient à 1 mission |
| MISSION — MESSAGE | (1,1) — (0,N) | chat rattaché à la mission (pas à la demande) |
| MISSION — PAIEMENT | (1,1) — (0,1) | un paiement par mission max ; le paiement n'existe qu'après acceptation |
| PAIEMENT — ECRITURE | (1,1) — (1,N) | le journal d'écritures est alimenté par le simulateur et les confirmations ; jamais modifié |
| MISSION — AVIS | (1,1) — (0,1) | un avis par mission, après clôture |
| ALERTE — MESSAGE/UTILISATEUR/MISSION | (0,N) — (0,1) chacune | une alerte pointe vers au plus un message, une mission, un utilisateur |
| OTP — UTILISATEUR | (0,N) — (0,1) | codes éphémères, pas de conservation |

## Règles de gestion issues du CDC

1. **Auto-relation rôle** : `UTILISATEUR` joue 3 cas (client, intervenant, responsable/admin) via `rôle`. Les relations DEMANDE/OFFRE/MISSION réutilisent la même entité avec des rôles différents — pas de table `clients`/`intervenants` séparées (un même compte peut cumuler).
2. **Une seule offre acceptée** par demande → contrainte applicative + `statut` des autres offres passé à `refusee` dans la même transaction.
3. **Mission = point de regroupement** : chat, étapes, paiement, avis et alerte s'y rattachent (et non à la demande) car ils n'existent qu'après acceptation.
4. **DEMANDE.details** : attributs variables selon `type` → modélisé en JSON plutôt qu'en 4 sous-entables (MLD §3). Alternative MERISE « pure » : 4 entités filles, mais alourdit sans gain pour 8 jours — noté en ADR.
5. **Paiement séquentiel** : `ECRITURE` n'est pas supprimable ni modifiable (append-only).
6. **ADRESSE** : pour `type=maison`, l'adresse n'est pas dans DEMANDE mais dans `details` et n'est exposée qu'après acceptation → champ `adresse_visible_le` sur MISSION trace le déblocage.
7. **CONTACT** : aucune entité ne contient de téléphone/e-mail exposable ; `email` vit dans UTILISATEUR mais n'est jamais sérialisé vers un tiers (test automatisé).

## Cycle de vie

```
DEMANDE :  brouillon → publiee → attribuee → en_cours → cloturee | annulee
MISSION  :  attribuee → en_cours → preuve_deposee → en_route → livree
            → confirmee | litige | annulee
PAIEMENT :  initie → attente_fonds → seqestre → versement_envoye
            → attente_confirmation → cloture | litige
OFFRE    :  proposee → acceptee | refusee | retiree | expiree
```
