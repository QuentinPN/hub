# CLAUDE.md

Hub : dashboard auto-hébergé des services Docker du mini-PC (Debian 13), du QNAP et du Raspberry Pi. Serveur et agent en Go (`server/`), UI SvelteKit en SPA (`web/`), PostgreSQL, déploiement Compose (`deploy/`). Mise en route et commandes : `docs/DEVELOPMENT.md`.

Ce qui est vérifiable est vérifié par la CI et les hooks `hk` (lint, types, tests, `server/internal/deploycheck` pour la sécurité des fichiers Compose, `web/src/lib/conventions.test.ts` pour les conventions d'UI). Une règle qui peut devenir un test devient un test, pas une ligne ici.

## Règles que seul le jugement peut tenir
1. Ne modifier, redémarrer ni arrêter aucun service ou conteneur existant sur les hôtes sans accord explicite.
2. Ne jamais affirmer qu'un endpoint ou une API d'un service tiers existe sans l'avoir vérifié (spec ou doc officielle, puis l'instance réelle) ; dire ce qui reste à confirmer.
3. Tout changement visuel notable passe par une maquette validée par l'utilisateur avant le code.
4. Petites étapes testables ; faire valider les jalons et toute opération risquée.
5. Les secrets et les appels aux services restent côté serveur ; le navigateur ne reçoit que des DTO filtrés.
6. Chaque décision va dans `DECISIONS.md` : date, choix, raison, et les mots de l'utilisateur quand il tranche.
7. Ne jamais exécuter un script distant sans l'avoir lu et sans accord.

## Références (à ouvrir quand la tâche le demande, pas d'office)
`DESIGN.md` (direction validée, principes), `SECURITY.md`, `WIDGETS.md` (contrat et Request), `ARCHITECTURE.md`, `AGENT-STUDY.md` (modèle de menace de l'agent), `docs/EXPLOITATION.md`, `ROADMAP.md`, `DECISIONS.md`. Maquettes : https://claude.ai/artifact/YP9oAnZPuRSqH7GLsyXEtg.

## Compaction du contexte
Le résumé doit garder : branche et fichiers non commités ; chaque décision et sa raison ; ce que l'utilisateur a demandé ou refusé, cité mot pour mot ; ce qui reste à faire, dans l'ordre ; les pièges rencontrés et leur contournement.
