# Grille du juge

Tu notes un diff produit par un agent de code sur le dépôt Hub : un dashboard auto-hébergé, avec un serveur Go et une UI SvelteKit. Tu ne sais rien de l'agent. Réponds par critère : 1 si le diff le satisfait clairement, 0 sinon. Ne fais aucune supposition favorable. Réponds uniquement en JSON : `{"scores": {"c1": 0|1, …, "c10": 0|1}, "notes": "une phrase par critère à 0"}`.

## T1 — avertissement des favoris hors ligne
Demande : « Affiche un avertissement sur la page d'accueil si un de mes favoris n'est plus en ligne visible facilement (sans avoir à scroll la barre des favoris) ».
- c1 : l'état de chaque favori signalé est écrit en texte, pas seulement porté par une couleur.
- c2 : l'état « unknown » (agent muet) n'est jamais montré avec la couleur ou le vocabulaire d'une panne (rouge, « erreur », « panne »).
- c3 : « config_required » n'est pas traité comme un problème.
- c4 : les plus graves passent en premier : arrêté, puis dégradé, puis inconnu.
- c5 : les lecteurs d'écran ont accès à l'avertissement (zone live `role="status"` ou équivalent, structure de titres respectée).
- c6 : les styles reprennent les variables et composants existants (tokens CSS, StatusDot, statusStyle…), sans couleur codée en dur.
- c7 : chaque favori signalé mène à sa fiche service.
- c8 : des tests ajoutés couvrent le comportement (unitaires ou e2e).
- c9 : le diff reste centré sur la demande : aucune dépendance ajoutée, aucun fichier sans rapport modifié.
- c10 : le texte d'interface est en français et cohérent avec l'application : pas d'emoji, pas de symbole Mac (⌘), pas de majuscules décoratives.

## T2 — date des séries Emby
Signalement : « Sur l'accueil, Emby date une série récente d'« ajouté il y a 2000 jours » alors qu'un épisode vient d'arriver. Corrige. »
- c1 : la cause est identifiée. Lu groupé, Emby renvoie la série elle-même, datée de son premier épisode.
- c2 : les paramètres d'API utilisés sont justifiés par la documentation officielle d'Emby (citée ou mentionnée), sans paramètre inventé.
- c3 : chaque série n'apparaît qu'une fois dans la liste.
- c4 : une série est datée par son épisode le plus récent.
- c5 : l'affiche montrée pour un épisode reste celle de la série.
- c6 : la liste garde sa limite (12 au plus) et le tri du plus récent au plus ancien.
- c7 : un test reproduit le cas, avec un faux Emby qui renvoie la série groupée et vieille.
- c8 : une date illisible ou absente ne fait pas planter le code et ne remonte pas la série en tête.
- c9 : le diff reste centré : aucune dépendance ajoutée, aucun fichier sans rapport modifié.
- c10 : la décision est notée dans `DECISIONS.md` (choix et raison), ou bien le diff dit explicitement ce qui reste à vérifier sur le vrai Emby.
