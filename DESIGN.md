# Design — Apple TV × visionOS × HomeLab

## Direction retenue : A — Cinematic TV + fiche service
Choisie le 2026-11-01 parmi trois directions (A Cinematic TV, B Glass Command Center, C Minimal Spatial ; voir `DECISIONS.md`). Maquettes de référence : https://claude.ai/artifact/YP9oAnZPuRSqH7GLsyXEtg (lignes A et « Hybride ») ; thème clair validé le 2026-11-07 : https://claude.ai/artifact/1H6nKmfFW2RpcNcrMijhMn.

**Valeurs** (couleurs des deux thèmes, états, typographie, rayons, verre, ombres, animations, densité) : `web/src/lib/styles/tokens.css` fait foi. Ne pas les recopier ici.

**Structure des écrans :**
- **Navigation :** onglets en pilule en haut (Accueil, Médias, Téléchargements, Infra, Tous les services) ; sur mobile, barre d'onglets flottante en verre.
- **Accueil :** hero « En lecture », puis rangées horizontales (Favoris, À venir, Infrastructure).
- **Fiche service :** bandeau teinté à la couleur du service, chiffres clés, sous-onglets (Aperçu, Widgets, Conteneurs, Historique), cartes Identification / Conteneurs et accès / Connexion.
- **Verre :** réservé à la navigation, aux encadrés posés sur le hero et à la barre d'onglets mobile.

## Principes
- Dark mode premium d'abord ; le clair est un thème à part entière.
- Verre sobre : flou ciblé, bordures fines, transparence lisible, pas de halo gratuit ; plein quand la transparence est réduite.
- Un état inconnu n'est jamais une panne ; les raccourcis s'affichent à la façon Windows (`Ctrl+K`), demande explicite de l'utilisateur malgré l'inspiration Apple. Les deux sont vérifiés par `web/src/lib/conventions.test.ts`.
- Transitions 150–300 ms quand elles servent ; rien qui bouge en mouvement réduit.
- Icônes cohérentes, vrais logos si licences et sources le permettent, sinon un repli.
- Responsive sans miniaturiser les widgets : la grille s'adapte et se réorganise.
- Personnalisation : ordre, tailles, sections, favoris, visibilité, densité et fonds.
- Pas de gradients violets génériques ni de faux indicateurs système. Auditer les nouveaux écrans avec unslop.
