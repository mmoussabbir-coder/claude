# La Doublure : reprendre le travail ici

Jeu de plateforme 2D en React 19, Vite et TypeScript, dessin sur canvas, éditeur de salles, multijoueur jusqu'à 8.

## Lancer
`npm install`, puis `npm run dev`, puis ouvrir http://localhost:3000. Vérifier : `npm run lint`, `npm test`. Version pour les amis, sans éditeur : `npm run build:friends`. Page en ligne GitHub Pages : `npm run build:pages` (dossier `docs/jouer`). `README.md` donne le reste.

## Où en est le jeu
12 chapitres jouables du début à la fin, trois styles d'image (affiche pour les chapitres 1 à 4, théâtre de papier 5 à 8, encre 9 à 12), chacun avec sa musique et ses bruitages, histoire complète en français et en anglais, boss, éditeur, multijoueur en ligne.

**Idée suivante, pas commencée** : refaire les chapitres 5 à 12 au niveau des chapitres 1 à 4 (salles, décors, personnages présents dans les salles, dialogues).

**À surveiller** : la fluidité. Les images de décor sont peintes à l'avance par des ouvriers (`paintWorker`) et posées par la carte graphique ; ne rien peindre de lourd pendant qu'on joue. Il peut rester un petit accroc au passage d'un style à l'autre (fin des chapitres 4 et 8).

## Règles demandées par le créateur du jeu
- Ne pas changer les sensations de déplacement du joueur.
- Ne jamais écraser les salles que le joueur a modifiées et sauvegardées (`localStorage`, clé `gravity_protocol_room_edits_v1`).
- Aucun symbole religieux, et rien qui ressemble à une croix : barreaux, poteaux, mâts, clôtures, panneaux.
- Pas d'effet de verre, pas de 3D réaliste.
- Peu de texte pendant qu'on joue. L'histoire doit rester logique, et celui qui parle doit être présent dans la salle.
- Les tests, `npm run lint` et la construction doivent passer avant de garder un changement.
