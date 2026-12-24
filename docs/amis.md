# La version pour les amis

Le jeu entier (12 chapitres), le multijoueur sur le même ordinateur et en ligne, un bouton « Donner mon avis ». Pas d'éditeur, pas de codes de niveaux.

| Je veux… | Commande |
| --- | --- |
| construire la page | `npm run build:friends` → `build/friends` |
| la servir avec le jeu en ligne | `npm run start:friends`, puis http://localhost:3000 |

L'interrupteur est `IS_FRIENDS` dans `src/game/demo.ts`.

## L'adresse à envoyer

`npm run build:pages` écrit le jeu dans `docs/jouer`. GitHub Pages sert le dossier `docs` de cette branche : l'adresse est
https://mmoussabbir-coder.github.io/claude/jouer/. Gratuit, sans carte, rien ne s'endort.
Pour mettre à jour le jeu des amis : relancer la commande, enregistrer, envoyer. Réglage une seule fois, dans GitHub :
Settings, Pages, « Deploy from a branch », la branche, dossier `/docs`.

(Render demande une carte bancaire même pour son offre gratuite : abandonné.)

## Trois façons de jouer en ligne

- **D'ordinateur à ordinateur** (`src/game/peerLobby.ts`, bibliothèque Trystero), celle de l'adresse ci-dessus. Des relais
  publics servent seulement à se trouver ; ensuite les joueurs se parlent directement. Le salon donne un lien à envoyer
  (`?salon=AB23`). Certains réseaux (entreprise, école, parfois téléphone) refusent la connexion directe : le jeu le dit.
- **Par la page** quand le jeu est ouvert sur claude.ai. Il faut être connecté à Claude et invité. Les salons s'affichent seuls.
- **Avec le serveur** (`server.ts`), si un jour le jeu a son hébergeur : `npm run start:friends`.

Les deux premières partagent `src/game/roomWire.ts` : chaque joueur publie son état, le premier arrivé mène la partie, et le
suivant prend sa place s'il s'en va. Le reste du jeu ne voit aucune différence : tout parle les messages de
`src/game/onlineProtocol.ts`.

## Donner mon avis

Dans la pause et sur l'écran d'accueil (`FeedbackModal.tsx`) : une note, la difficulté, deux questions, et l'endroit où le joueur en est. Le jeu n'envoie rien : il prépare un message à copier.
