# ADR-05 : LiveKit self-hosted pour les appels audio

**Statut** : acceptée · **Date** : J1 · **Décideurs** : binôme

## Contexte

Le CDC impose des appels audio entre client et intervenant, **sans exposer de
contacts** et sans que le WAF HTTP puisse inspecter le média WebRTC.

## Options

| Option | Pour | Contre |
|---|---|---|
| **a) LiveKit self-hosted (conteneur)** | Contrôle total, pas de coût, jetons gérés par notre API, TURN intégré, données sur notre infra | Config à maintenir ; nécessite HTTPS en démo en ligne |
| b) LiveKit Cloud | Zéro config serveur | Dépendance externe, coût, jetons côté cloud, données vers un tiers — contraire à l'esprit « ne pas exposer » |
| c) WebRTC brut maison | Pas de dépendance | Énorme complexité (SFU, TURN, traversée NAT) — ingérable en 8 jours |
| d) Simple lien de visio externe | Simple | Ne prouve rien, pas de contrôle d'accès par mission |

## Décision

**Option (a)** : conteneur `livekit` dans `infra/livekit/` (réseau `edge` —
seul service média à publier des ports avec le WAF/Nginx). L'API délivre un
jeton **courte durée** via `POST /missions/{id}/call-token` après avoir vérifié
que l'appelant est participant de la mission ; le claim `room` est figé sur
`mission-{id}` ; le pseudonyme est injecté comme nom affiché.

## Conséquences

- **+** Aucun média ne transite par l'API ni par le WAF : le jeton est le seul
  sésame, à durée limitée, par mission.
- **+** TURN masque les IP des participants ; aucun enregistrement.
- **−** En démo en ligne, HTTPS obligatoire (micro + PWA installable) —
  bascule possible vers LiveKit Cloud si le domaine n'est pas prêt (noté en
  ADR de repli).
- **Impact** : `infra/livekit/livekit.yaml`, endpoint `call-token`,
  `front` = SDK LiveKit côté client.
