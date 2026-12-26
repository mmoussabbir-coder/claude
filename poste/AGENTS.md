# Poste restante : reprendre le travail ici

Jeu de plateforme 2D en TypeScript, sans bibliothèque de jeu (WebGL2, craie sur papier noir). Lire dans l'ordre : ce fichier, `PLAN.md` (l'histoire complète, les 8 chapitres, les 8 boss, qui touche à quoi), puis `DESIGN.md`.

## Lancer
`npm install`, puis `npm run dev`, puis ouvrir http://localhost:3000. Vérifier : `npm run lint`, `npm test`. Construire : `npm run build` (dossier `dist`).
Raccourcis pour regarder : `/?script&room=4-9` ouvre une salle ; dans la console `openRoom('1-10')`. `node tools/look.mjs DOSSIER 1-3` prend des photos des salles (demande Playwright).

## Où en est le jeu
**Fini, prouvé par les tests**
- Règles : course, saut, plongée dans la neige, eau et souffle, glace fine, neige pourrie, froid, lampes, corbeaux, boules de neige, glaçons, plaques flottantes, branches (`src/sim/world.ts`, `src/sim/movers.ts`).
- Chapitres 1 à 4 : 36 salles, chacune traversable, chaque lettre prenable.
- Boss : Rousse (`fox`, 1-10), le chasse-neige (`plough`, 2-7), la chouette Hortense (`owl`, 3-7).
- Ciels, décors lointains et timbres des 8 chapitres ; scènes écrites pour les 8 chapitres (`src/play/story.ts`, `src/play/stage.ts`), nouveaux personnages (`src/cast/`), page « Courrier ».

**Commencé, à finir**
- Boss du train (`train`, 4-9) : le combat se joue et peut être gagné, deux de ses tests échouent encore (`test/boss-train.test.ts`).
- Rousse : le combat se gagne, mais le joueur automatique tombe parfois ; à relire à la main.
- Chapitre 3 : 7 salles, 3 de plus étaient prévues.

**À faire**
- Chapitres 5 à 8 : `src/rooms/ch5.ts` à `ch8.ts` ne contiennent que des salles d'essai vides. Environ 9 salles chacun, idées dans `PLAN.md`.
- Boss `bear` (5-9), `pike` (6-9), `slope` (7-9), `rousse` (8-8) : pour l'instant ils gagnent tout seuls après 1,5 s. Les fichiers à remplir : `src/sim/boss/X.ts` (règles), `src/play/bosses/X.ts` (dessin), `src/sound/more/X.ts` (bruits), `test/bots/X.ts` et `test/boss-X.test.ts` (preuve). Prendre `fox` ou `plough` comme modèle. Rousse est déjà dessinée : `src/cast/fox.ts`.
- 8-9, le village la nuit : la dernière salle, la scène de fin existe déjà.
- Décors propres aux chapitres 1 et 5 à 8 : `src/chalk/decor/chN.ts` (chiffres sur les cartes).
- Musiques des chapitres 5 à 8 et des nouveaux boss : `tools/music.ts` (il faut ffmpeg) ; en attendant `src/sound/index.ts` réutilise celles des chapitres 1 à 4.

Les tests qui échouent aujourd'hui sont ceux des chapitres 5 à 8 et les deux du train : c'est attendu tant que ce n'est pas fait.

## Règles demandées par le créateur du jeu
- Ne pas changer la façon dont Léon bouge (`src/sim/tune.ts`).
- Aucun symbole religieux, et rien qui ressemble à une croix : barreaux de fenêtre, poteaux, panneaux, mâts, clochers.
- Dessin à plat, craie. Pas d'effet de verre, pas de 3D, rien de réaliste, ni violet ni rose.
- Pas d'aide à l'écran qui rend un boss facile : ni flèche, ni cible, ni phrase. Le corps du boss annonce ses coups.
- Peu de texte pendant qu'on joue ; les scènes sont courtes et l'histoire doit rester logique.
- Le jeu doit rester fluide : rien de lourd calculé pendant qu'on joue.
- Les numéros des salles ne changent jamais, et la sauvegarde garde sa clé `poste-restante-1`.
- Une salle ajoutée doit passer `test/rooms-N.test.ts` avant d'être gardée, puis être regardée à l'écran.
