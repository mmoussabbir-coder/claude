# La version pour les amis

Le jeu entier (12 chapitres), le multijoueur sur le même ordinateur et en ligne, un bouton « Donner mon avis ». Pas d'éditeur, pas de codes de niveaux.

| Je veux… | Commande |
| --- | --- |
| construire la page | `npm run build:friends` → `build/friends` |
| la servir avec le jeu en ligne | `npm run start:friends`, puis http://localhost:3000 |

L'interrupteur est `IS_FRIENDS` dans `src/game/demo.ts`.

## Deux façons de jouer en ligne

- **Avec le serveur** (`server.ts`) : pour une adresse à soi, sur un hébergeur. Aucun compte à créer pour les joueurs. Le salon donne un lien à envoyer (`?salon=AB23`). `render.yaml` décrit l'installation sur Render.
- **Par la page** (`src/game/roomWire.ts`) : quand le jeu est ouvert comme page sur claude.ai, sans serveur. Chaque joueur y publie son état, le premier arrivé mène la partie, et le suivant prend sa place s'il s'en va. Il faut être connecté à Claude et invité sur la page. Les salons ouverts s'affichent tout seuls.

Le reste du jeu ne voit pas la différence : les deux parlent les messages de `src/game/onlineProtocol.ts`.

## Donner mon avis

Dans la pause et sur l'écran d'accueil (`FeedbackModal.tsx`) : une note, la difficulté, deux questions, et l'endroit où le joueur en est. Le jeu n'envoie rien : il prépare un message à copier.
