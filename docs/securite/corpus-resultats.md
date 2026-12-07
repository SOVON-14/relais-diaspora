# Resultats evaluation — detecteur de contacts

**Exigence CDC** : rappel >= 90 %, precision >= 85 % sur un corpus de
60 messages etiquetes (30 contacts / 30 normaux).

## Methode

- Corpus : `api/tests/Corpus/*.txt` — `contact_XX.txt` = coordonnees
  directes attendues, `normal_XX.txt` = messages metier legitimes.
- Evaluateur : `scripts/detect-eval.py` appelle le **vrai**
  `App\Services\ContactDetector` via PHP (aucune duplication de regles).
- Le meme calcul est expose en production par
  `GET /api/v1/admin/moderation/metrics` (role responsable|admin) et
  verrouille en test par `api/tests/Unit/CorpusDetectionTest.php`.

## Resultats (dernier run)

| Metrique | Valeur | Seuil | Statut |
|---|---|---|---|
| Vrais positifs | 30 / 30 | — | — |
| Faux positifs | 0 | — | — |
| Faux negatifs | 0 | — | — |
| Vrais negatifs | 30 / 30 | — | — |
| **Rappel** | **1.000** | >= 0.90 | OK |
| **Precision** | **1.000** | >= 0.85 | OK |

Reproduction : `python scripts/detect-eval.py` depuis la racine du repo.

## Regles du detecteur (rappel)

| Signal | Score |
|---|---|
| Email | 0.95 |
| Telephone international `+XX…` (separateurs toleres) | 0.90 |
| Format togolais `228 …` | 0.90 |
| WhatsApp / wa.me | 0.90 |
| Reserves sociaux / `@pseudo` | 0.90 |
| 8 chiffres + mot-cle de contact | 0.90 |
| 8 chiffres sans mot-cle (prix, references) | 0.60 → non flagge |

Seuil de flag : score >= 0.70.

## Limites connues (a assumer en soutenance)

- **Corpus redige en interne** : les exemples sont representative des
  formats Frequents (email, +228, whatsapp, pseudos) mais pas
  exhaustifs — le detecteur est une approche par regles, pas du ML.
- Contournements possibles : "zero deux zéro deux...", chiffres en
  toutes lettres, images de captures d'ecran — hors perimetre J3.
- Le masquage est **silencieux cote UI** : l'utilisateur voit son
  message avec `***` a la place des coordonnees + alerte back-office.
