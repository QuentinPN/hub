# Tests

Tout ce qui est vérifié tourne dans la CI (`.gitea/workflows/ci.yml`) ; le hook `pre-push` de `hk` en rejoue la partie sans service. Les tests sont la spécification : ce fichier ne dit que où les trouver et ce qui, volontairement, n'est pas testé.

## Où
- **Serveur Go** (`server/`, `go test -race`, PostgreSQL de la CI) : découverte et réconciliation, agent et mTLS, API, auth, secrets, migrations, sauvegarde et restauration, widgets contre des API simulées. Sécurité : `api/routes_auth_test.go` (seules les routes listées sont publiques), contrôles CSRF par `Sec-Fetch-Site`, `urlcheck` (SSRF), `deploycheck` (fichiers Compose).
- **UI** (`web/`) : Vitest pour la logique et les conventions (`src/lib/conventions.test.ts` : raccourcis, couleurs d'état, aucune injection de HTML) ; Playwright sur l'API simulée (`e2e/`) en 1440 et 390 px, avec axe (WCAG 2.2 AA, thèmes sombre et clair), focus visible, mouvement réduit et reflow à 320 px.
- **Build** : `npm run budget` limite le JS livré ; `npm audit` bloque les failles hautes et critiques ; serveur et agent compilés pour amd64 et arm64.

## Pas testé, volontairement
- **Régression visuelle par capture** : les rendus diffèrent entre le Pi (aarch64) et le runner (amd64), et une base d'images à maintenir coûte plus qu'elle ne protège pour un seul utilisateur. Les changements visuels passent par une maquette validée.
- **Retour arrière d'une migration** : les migrations ne vont que vers l'avant ; le retour arrière, c'est la restauration d'une sauvegarde (`TestRestoreCommand`, `docs/EXPLOITATION.md`).
- **RBAC** : un seul compte, donc aucun rôle à tester ; l'accès sans session l'est.
- **Parcours e2e avec vrais agents et vraie base** : couverts côté Go (`agentsrv`, `pgstore`), pas dans le navigateur.
- **Charge** (nombreux services) : non mesurée. L'inventaire est servi en entier (34 services aujourd'hui) ; seul l'historique est paginé.
