# Chapitre 8 — Les Archives : où on en est (nuit du 17 décembre)

## Ce qui est fait et marche
Chapitre jouable de bout en bout, branché après La Centrale, zone 7 à lui (violet encre, lampes pâles).
Quatre serrures et une salle de fin. Chacune est prouvée par le solveur : la salle se résout, et la variante
sans sa clé échoue.

| Salle | Idée clé | Preuve |
|---|---|---|
| 1 Le Sélecteur | un sélecteur bascule à chaque contact, aussi par en dessous : le frapper depuis le pont en dérivant vers la marche qu'il fait apparaître | 809 états ; sans le 2e sélecteur : échec |
| 2 Le Mur Porteur | le pilier fissuré est la seule marche ; foncer dedans (le réflexe) brûle le dash dont le gouffre a besoin | 21 825 états ; sans le pilier : échec |
| 3 Le Budget | un cristal de dash se consomme même dash plein : le 1er est sur l'arc du saut naturel, il faut dasher d'abord | 1 014 états ; sans l'un ou l'autre cristal : échec |
| 4 La Gravité Comptée | un cristal violet ignore Nova tant qu'elle tient une charge : basculer juste après le 1er, le 2e est sur la montée, seul moyen de redescendre du plafond | 5 231 états ; sans l'un ou l'autre : échec |
| 5 La Salle de Lecture | sortie, registre optionnel (N-0), carte « À SUIVRE » | — |

Moteur : en mode précision, les murs fissurés cassés depuis l'ancre de la salle reviennent à la mort (comme
les sélecteurs et les cristaux). Sans ça, un mauvais choix bloquait la salle pour toujours.

Outils : `try-rooms.ts archives <salle> --path --variant=ligne:col:char,...` (voir docs/world-design-plan.md §7).

## Pas vérifié
- Je n'ai pas joué ces salles à la main. Rendu vu en jeu pour la salle 1 seulement (le panneau du
  navigateur était caché la nuit, il ne redessinait plus).
- Le Mur Porteur : un dash au sol ne casse que le bas du pilier ; le haut reste une marche utilisable. Le
  piège tient quand même : foncer dedans au bord du gouffre te fait tomber sans dash. Mais ce n'est pas
  encore un vrai « choix définitif ».
- La Gravité Comptée : la fenêtre pour basculer est généreuse. Le piège pourrait être plus franc, avec un
  2e cristal qu'on traverse naturellement charge en main.

## Ce qui reste (salles suivantes, une par une, avec la preuve)
1. **Le disjoncteur** (Tesla + sélecteur) : un fil Tesla qui finit contre un sélecteur le bascule ; la
   branche choisie au croisement décide de l'état à l'arrivée. D'abord vérifier en jeu qu'une sortie de fil
   contre un sélecteur le touche bien (bond « mur devant » : vx 360, vy -660).
2. **La parité** : un sélecteur dans un mur qu'on escalade bascule à chaque touche ; arriver en haut dans le
   bon état demande de compter.
3. **Le vrai chemin définitif** : un couloir d'une case de haut (Nova fait 46 px), où un dash casse tout le
   mur fissuré. Le casser ferme l'autre chemin.
4. **La serrure du chapitre** : une dernière salle qui demande les trois idées d'avant.
5. Plus tard : la couche électrique (interrupteurs, portes E, ponts) n'a jamais servi en mode précision ; à
   vérifier avant de s'en servir.