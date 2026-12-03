# ADR-06 : Chat via API REST + notifications Reverb

**Statut** : acceptée · **Date** : J1

## Contexte

Le chat doit être temps réel. Faut-il transporter les messages en WebSocket
direct, ou REST + notifications ?

## Options

- **REST + Reverb** : POST/GET `/missions/{id}/messages` pour le contenu,
  Reverb n'émet que « nouveau message » (payload = ID).
- Chat 100 % WebSocket (canaux privés Reverb).

## Décision

**REST + Reverb**. Le WAF/ModSecurity n'inspecte pas le WebSocket : si le
contenu passait par WS, il échapperait à la validation HTTP. En REST, chaque
message traverse le même pipeline (auth, rate limit, détecteur de contacts,
Form Request) — le temps réel n'est assuré que pour la **notification**.

## Conséquences

- **+** Le détecteur de contacts s'applique à 100 % des messages, sans exception.
- **+** Historique paginé simple via API (IndexedDB pour le hors-ligne).
- **−** Latence perçue légèrement supérieure à un push WS — acceptable pour
  du chat de mission.
- **Impact** : `messages` journal immuable, `contenu_affiche` masqué,
  événements Reverb sans contenu sensible.
