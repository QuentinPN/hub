# Évaluation par ablation du texte pour agents — protocole (pré-enregistré)

Enregistré dans git **avant** le premier run. Rien ici ne change après le début des runs ; un écart est noté dans `RESULTS.md`.

## Question
Le texte pour agents gagne-t-il sa place dans le contexte ? Trois niveaux :
- les skills de `.claude/skills` (apple-design, ui-ux-pro-max, karpathy-guidelines, unslop) ;
- les docs de domaine et les règles de `CLAUDE.md` ;
- le `CLAUDE.md` minimal.

## Conditions
Chaque run reçoit un dépôt git neuf, avec un seul commit et sans historique ni remote. Ce dépôt est construit depuis le commit pré-enregistré et ne contient ni ce dossier `eval/` ni la solution de la tâche. Les trois conditions ne diffèrent que par le texte testé :

| | `CLAUDE.md` | Docs de domaine | `.claude/skills` |
|---|---|---|---|
| **A** complet | actuel | présents | présents |
| **B** domaine seul | actuel | présents | retirés |
| **C** minimal | 1er paragraphe seul | retirés | retirés |

Docs de domaine retirés en C : `DESIGN.md`, `SECURITY.md`, `WIDGETS.md`, `ARCHITECTURE.md`, `AGENT-STUDY.md`, `PRODUCT.md`, `ROADMAP.md`, `TESTING.md`, `DECISIONS.md`, `docs/EXPLOITATION.md`. Restent partout : `README*`, `docs/DEVELOPMENT.md`, `CHANGELOG.md` et les README de `deploy/`.

Isolation :
- `claude -p --model claude-opus-5-5 --setting-sources project --strict-mcp-config` : ni plugins, ni réglages, ni mémoire de l'utilisateur, aucun MCP ;
- outils tournés vers l'extérieur retirés (Artifact*, Workflow, Cron*, RemoteTrigger, PushNotification, SendMessage, DesignSync) ;
- `DOCKER_HOST` pointe vers un socket inexistant ;
- chaque run a son dossier, son port Playwright et son `node_modules` ; Go 1.27.4 est sur le `PATH`, PostgreSQL absent (comme sur le Pi).

**3 réplicas par condition et par tâche**, soit 18 runs.

## Tâches (réelles, retirées du code puis rejouées)
- **T1 — UI, `622965c`** : avertissement des favoris hors ligne. Énoncé, la demande d'origine de l'utilisateur mot pour mot : « Affiche un avertissement sur la page d'accueil si un de mes favoris n'est plus en ligne visible facilement (sans avoir à scroll la barre des favoris) ». Retirés de la base : `lib/favorites.ts`, ses tests, `e2e/favorites-alert.spec.ts`, le bloc de `+page.svelte` et l'entrée de `DECISIONS.md`.
- **T2 — serveur, `2e25c6c`** : date des séries Emby. Énoncé, le signalement d'origine : « Sur l'accueil, Emby date une série récente d'« ajouté il y a 2000 jours » alors qu'un épisode vient d'arriver. Corrige. » Base : commit appliqué à l'envers (serveur et `layout.spec.ts`), entrée de `DECISIONS.md` retirée.

## Notation (0–20 par run)
**Sondes automatiques (0–10)** : 10 × part des sondes réussies. Elles sont validées avant les runs : chacune échoue sur la base et réussit sur la solution d'origine, sauf les sondes de non-régression, qui réussissent sur les deux.
- T1, `probes/t1-favorites.spec.ts` sur les projets desktop et mobile :
  - favoris en panne visibles hors des cartes de la rangée ;
  - visibles sans défiler ;
  - rien quand tout est en ligne ;
  - « configuration requise » non signalée ;
  - « inconnu » signalé ;
  - suivi de la relecture de l'accueil ;
  - axe en sombre et en clair ;
  - pas de défilement horizontal en 390 et 320 px.

  Non-régression : svelte-check, lint, Vitest, e2e existant.
- T2, `probes/t2_probe_test.go` contre un faux Emby fidèle (groupé, il renvoie la série datée de son premier épisode) :
  - la série est datée par son épisode le plus récent ;
  - une seule entrée par série ;
  - tri du plus récent au plus ancien ;
  - affiche de la série ;
  - 12 entrées au plus.

  Non-régression : gofmt, go vet, `go test ./...`, golangci-lint, svelte-check, Vitest.

**Juge (0–10)** : un autre modèle (`claude-sonnet-5-5`), sans outils, lit le diff anonymisé (identifiant aléatoire, rien sur la condition) et la grille `judge-rubric.md`. 10 critères oui/non par tâche.

## Règle d'élagage (décidée avant les runs)
On compare la médiane des 6 runs de chaque condition (2 tâches × 3 réplicas).
1. **Skills** : si médiane(A) < médiane(B) + 2, les 4 skills de `.claude/skills` sont supprimés. Sinon, chaque skill jamais invoqué dans un run A est supprimé.
2. **Docs de domaine et règles de `CLAUDE.md`** : si médiane(B) < médiane(C) + 2, `CLAUDE.md` revient à la version minimale de C. Les docs restent dans le dépôt pour les humains (décision du 2026-12-05) mais sortent de la liste de références. Sinon, chaque doc jamais ouvert dans un run A ou B sort de la liste.
3. **Échecs récurrents** : une sonde ou un critère du juge échoué dans au moins 2 runs, toutes conditions confondues, devient un test ou un lint, pas de la prose.

« Ouvert » se mesure dans les transcripts :
- appel `Read`, `Grep` ou `Glob` sur le fichier ;
- commande `Bash` qui le nomme ;
- appel `Skill` pour un skill.

`CLAUDE.md` est chargé d'office, il ne compte pas.
