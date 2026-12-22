# La démo gratuite (chapitres 1 à 4)

La démo est le même jeu, coupé après le chapitre 4. Il n'y a rien à recopier : une correction dans une salle des chapitres 1 à 4 arrive dans les deux.

| Je veux… | Commande |
| --- | --- |
| essayer la démo pendant le développement | `npm run dev:demo`, puis http://localhost:3001 |
| construire la page de la démo | `npm run build:demo` → `build/demo` |
| construire le programme Windows | `npm run desktop:demo` → `build/desktop` |
| le même pour Linux / Steam Deck | `node scripts/package-desktop.mjs linux` (après `build:demo`) |

## Ce qui change par rapport au jeu complet

- 72 salles, 4 chapitres. La dernière salle (`pw_f7_examen`) est fermée à droite : une sortie, une scène, puis l'écran de fin (`DemoEndModal.tsx`).
- Pas d'éditeur, pas de codes de partage, pas de jeu en ligne. La démo ne se connecte à aucun service.
- Une sauvegarde à part (`world_protocol_demo`).
- Les modifications de salles faites dans l'éditeur restent dans le navigateur où elles ont été faites : elles ne sont pas dans la démo.

L'interrupteur est `src/game/demo.ts`. `src/game/demo.test.ts` vérifie que la démo se termine et que l'écran de fin annonce les vrais chapitres.

## À faire quand la page Steam existe

- Mettre son adresse dans `STEAM_PAGE_URL` (`src/game/demo.ts`) : le bouton « Ajouter à ma liste de souhaits » apparaît tout seul à la fin de la démo.
- Le programme ne parle pas encore à Steam (succès, sauvegarde en ligne) : il faudra ajouter Steamworks dans `electron/main.cjs`.
