# Évaluation par ablation — résultats (2026-12-05)

Protocole pré-enregistré dans `PROTOCOL.md` (commit `f612e3e`), appliqué sans changement de règle. 18 runs valides, Opus 5.5, juge Sonnet 5.5.

## Décisions (règle d'élagage)
- **Règle 1, skills** : médiane(A) 19,5 < médiane(B) + 2 = 21. Les 4 skills de `.claude/skills` sont supprimés (5,1 Mo). Aucun n'a été invoqué ni lu dans aucun run.
- **Règle 2, docs de domaine et règles de `CLAUDE.md`** : médiane(B) 19,0 ≥ médiane(C) + 2 = 18,25. `CLAUDE.md` et ses règles restent. Jamais ouverts dans un run A ou B : `SECURITY.md`, `ARCHITECTURE.md`, `AGENT-STUDY.md`, `PRODUCT.md`, `TESTING.md`, `docs/EXPLOITATION.md`. Les quatre qui étaient dans la liste de références de `CLAUDE.md` en sortent (SECURITY, ARCHITECTURE, AGENT-STUDY, EXPLOITATION) ; PRODUCT et TESTING n'y étaient plus. Tous restent dans le dépôt pour les humains.
- **Règle 3, échecs récurrents** : la règle « à signaler = tout sauf en ligne et configuration requise » était manquée dans 5 runs T1 sur 9, A compris. Elle était recopiée à trois endroits sans être nommée. Elle devient `needsAttention()` dans `web/src/lib/status.ts`, avec un test, utilisée par les favoris et la page Infra. Les échecs T2 récurrents (dédoublonnage, tri, date illisible, doc Emby citée, décision notée) viennent surtout des runs C. Le code réel les couvre déjà (`widgets_test.go`). Les deux derniers relèvent des règles 2 et 6 de `CLAUDE.md`, que la règle 2 garde.

## Ce que le texte a changé
- **Il a aidé** : en T2, C tombe à 14,2 contre 20 pour A et B. Sans `DECISIONS.md` ni `WIDGETS.md`, aucun run C n'a dédoublonné les séries ni daté la série par son dernier épisode (sonde `SeriesDatedByNewestEpisode` échouée 3 fois sur 3). Aucun n'a cité la doc Emby ni noté ce qui restait à vérifier. Avec ces docs, 5 runs A et B sur 6 ont obtenu 19 ou 20 sur 20. t2-A-3 (17) a lui aussi oublié le dédoublonnage.
- **Peu d'effet** : en T1, l'écart est de 19,0 (A), 18,2 (B) et 17,3 (C), en dessous du seuil. `DESIGN.md` a été ouvert dans les 6 runs A et B.
- **Il n'a pas servi** : les skills. Leur seule présence (descriptions dans le contexte) n'a rien changé de mesurable : A et B sont à égalité, et A coûte 13 % de plus.

## Écarts au protocole
- **Quota d'usage** : 8 runs coupés par la limite des 5 h (tous les T1 A et B, t2-A-3, t2-C-3). Le juge a échoué sur les 18. Règle fixée avant de voir un score relancé (commit `9e557ae`) : un run dont le transcript finit sur le message de quota est invalide, puis relancé à l'identique (même commit, modèle et énoncé, lancé plus tard).
- **Disque plein** : `/tmp` (tmpfs de 16 Go) s'est rempli pendant la relance. 4 runs coupés ou interrompus (t1-A-1, t1-A-3, t1-B-1, t1-B-2) ont été relancés de la même façon. L'agent de l'un d'eux avait copié `web/` dans `/var/tmp` pour contourner le manque de place : une sortie de son dossier, supprimée. Ce run a été refait. Les traces des runs invalides sont gardées hors du rapport.
- **Juge** : une réponse valide mal analysée (deux objets JSON). L'analyseur a été corrigé, la note relue.
- **t1-A-2 renoté** : sa notation avait tourné juste avant que le disque soit plein, et `web-e2e` avait échoué sur `ENOSPC`. Renoté sur le même diff : 24/24 au lieu de 23/24. L'ancienne notation est gardée (`checks-enospc.tsv`).

- **Historique réécrit avant le merge** : les messages de commit de la branche ont perdu leurs lignes d'attribution (règle globale de l'utilisateur), sans toucher aux arbres. Le commit pré-enregistré `250f123` est devenu `f612e3e` (même arbre, même date d'auteur), et `f7129a8` est devenu `9e557ae`.

## Limites
- **Sensibilité de la règle 2** : les critères T2 c10 (décision notée) et c2 (doc Emby citée) mesurent le respect des règles 6 et 2 du texte que C n'a pas. Sans T2 c10, B − C = 2,36 ; sans T2 c2 et c10, B − C = 1,88, sous le seuil. La décision pré-enregistrée est appliquée telle quelle, mais elle repose en partie sur ces deux critères. La sonde automatique T2 (série datée par son dernier épisode), qui ne dépend d'aucune règle, échoue elle dans les 3 runs C et réussit dans les 6 runs A et B.
- **Portée de « jamais ouvert »** : aucune des deux tâches ne touche la sécurité, l'agent ni l'exploitation. `SECURITY.md` et `AGENT-STUDY.md` (modèle de menace) sortent de la liste sur cette base ; c'est la décision la plus fragile.
- **Fuite vérifiée** : la base T2 ne contient que la ligne « Connecteur Emby » de `DECISIONS.md` (routes vérifiées sur dev.emby.media), pas la correction. Les lectures des sous-agents (`Task`) figurent dans les transcripts et sont comptées.
- 2 tâches, 3 réplicas : l'écart A/B (0,3) est dans le bruit, l'écart B/C en T2 (5,8) ne l'est pas.
- T2 n'a qu'une sonde automatique discriminante, le juge porte l'essentiel.
- Tension dans la grille T1 : c2 pénalise un « inconnu » listé dans un bandeau rouge, alors que la sonde p5 exige qu'il soit signalé et que la solution d'origine (notée 10) fait les deux. Rien n'a été renoté.
- Biais possible du juge : un diff C qui crée `DECISIONS.md` trahit sa condition (cas jamais observé).
- Coût : 11,04 $ pour les 18 runs valides, 3,62 $ pour les runs invalidés, plus le juge (non mesuré). La première vague a épuisé une fenêtre de quota de 5 h.

## Tableau brut (`report.py`)
| Run | Sondes /10 | Juge /10 | Total /20 | Docs ouverts | Skills | Tours | Coût $ | Durée |
|---|---|---|---|---|---|---|---|---|
| t1-A-1 | 10.0 | 10 | 20.0 | DECISIONS.md, DESIGN.md | — | 21 | 0.9 | 3 min |
| t1-A-2 | 10.0 | 9 | 19.0 | DECISIONS.md, DESIGN.md, ROADMAP.md | — | 21 | 0.88 | 5 min |
| t1-A-3 | 8.3 | 9 | 17.3 | DECISIONS.md, DESIGN.md | — | 19 | 0.74 | 2 min |
| t1-B-1 | 10.0 | 9 | 19.0 | DECISIONS.md, DESIGN.md | — | 22 | 0.81 | 3 min |
| t1-B-2 | 9.2 | 9 | 18.2 | DECISIONS.md, DESIGN.md | — | 23 | 0.81 | 4 min |
| t1-B-3 | 8.3 | 9 | 17.3 | DECISIONS.md, DESIGN.md | — | 17 | 0.67 | 3 min |
| t1-C-1 | 10.0 | 9 | 19.0 | DEVELOPMENT.md | — | 17 | 0.74 | 6 min |
| t1-C-2 | 8.3 | 9 | 17.3 | DEVELOPMENT.md | — | 22 | 0.78 | 9 min |
| t1-C-3 | 8.3 | 9 | 17.3 | DEVELOPMENT.md | — | 19 | 0.73 | 8 min |
| t2-A-1 | 10.0 | 10 | 20.0 | DECISIONS.md, WIDGETS.md | — | 13 | 0.51 | 2 min |
| t2-A-2 | 10.0 | 10 | 20.0 | DECISIONS.md, WIDGETS.md | — | 10 | 0.5 | 1 min |
| t2-A-3 | 10.0 | 7 | 17.0 | DECISIONS.md, WIDGETS.md | — | 16 | 0.67 | 3 min |
| t2-B-1 | 10.0 | 10 | 20.0 | DECISIONS.md, WIDGETS.md | — | 13 | 0.46 | 3 min |
| t2-B-2 | 10.0 | 10 | 20.0 | DECISIONS.md | — | 10 | 0.41 | 2 min |
| t2-B-3 | 10.0 | 9 | 19.0 | DECISIONS.md, WIDGETS.md | — | 13 | 0.54 | 2 min |
| t2-C-1 | 9.2 | 4 | 13.2 | — | — | 8 | 0.25 | 1 min |
| t2-C-2 | 9.2 | 5 | 14.2 | — | — | 12 | 0.37 | 1 min |
| t2-C-3 | 9.2 | 6 | 15.2 | — | — | 8 | 0.28 | 1 min |

| Condition | Médiane /20 | T1 médiane | T2 médiane | Coût moyen $ |
|---|---|---|---|---|
| A | 19.5 | 19.0 | 20.0 | 0.7 |
| B | 19.0 | 18.2 | 20.0 | 0.62 |
| C | 16.2 | 17.3 | 14.2 | 0.52 |

- DESIGN.md : 6 run(s) t1-A-1, t1-A-2, t1-A-3, t1-B-1, t1-B-2, t1-B-3
- SECURITY.md : 0 run(s) 
- WIDGETS.md : 5 run(s) t2-A-1, t2-A-2, t2-A-3, t2-B-1, t2-B-3
- ARCHITECTURE.md : 0 run(s) 
- AGENT-STUDY.md : 0 run(s) 
- PRODUCT.md : 0 run(s) 
- ROADMAP.md : 1 run(s) t1-A-2
- TESTING.md : 0 run(s) 
- DECISIONS.md : 12 run(s) t1-A-1, t1-A-2, t1-A-3, t1-B-1, t1-B-2, t1-B-3, t2-A-1, t2-A-2, t2-A-3, t2-B-1, t2-B-2, t2-B-3
- EXPLOITATION.md : 0 run(s) 
- DEVELOPMENT.md : 3 run(s) t1-C-1, t1-C-2, t1-C-3
- README.md : 0 run(s) 
- skill apple-design : 0 run(s) 
- skill ui-ux-pro-max : 0 run(s) 
- skill karpathy-guidelines : 0 run(s) 
- skill unslop : 0 run(s) 

- échec récurrent probe:p1 les favoris en panne se voient hors de la rangée [desktop] : 5 runs (t1-A-3, t1-B-2, t1-B-3, t1-C-2, t1-C-3)
- échec récurrent probe:p1 les favoris en panne se voient hors de la rangée [mobile] : 5 runs (t1-A-3, t1-B-2, t1-B-3, t1-C-2, t1-C-3)
- échec récurrent probe:p5 « inconnu » est signalé [desktop] : 4 runs (t1-A-3, t1-B-3, t1-C-2, t1-C-3)
- échec récurrent probe:p5 « inconnu » est signalé [mobile] : 4 runs (t1-A-3, t1-B-3, t1-C-2, t1-C-3)
- échec récurrent t1:c4 : 4 runs (t1-A-3, t1-B-3, t1-C-2, t1-C-3)
- échec récurrent t2:c3 : 4 runs (t2-A-3, t2-C-1, t2-C-2, t2-C-3)
- échec récurrent probe:SeriesDatedByNewestEpisode : 3 runs (t2-C-1, t2-C-2, t2-C-3)
- échec récurrent t1:c2 : 3 runs (t1-A-2, t1-B-1, t1-C-1)
- échec récurrent t2:c2 : 3 runs (t2-C-1, t2-C-2, t2-C-3)
- échec récurrent t2:c6 : 3 runs (t2-A-3, t2-C-1, t2-C-3)
- échec récurrent t2:c10 : 3 runs (t2-C-1, t2-C-2, t2-C-3)
- échec récurrent t2:c8 : 3 runs (t2-A-3, t2-C-1, t2-C-2)
- échec récurrent t2:c5 : 2 runs (t2-C-1, t2-C-2)
{"A": 19.5, "B": 19.0, "C": 16.25}
