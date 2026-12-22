# Plan de création des mondes (chapitres)

Ce document est **la seule chose à lire** avant de créer un chapitre. Il remplace la relecture des chapitres
précédents : tout ce qu'il faut en savoir est ici, ou se mesure avec un script.

## 1. Pourquoi les derniers mondes coûtaient plus cher et étaient moins bons

- **La conversation, pas le monde.** Chaque message renvoie tout l'historique de la session. Une session
  qui a duré plusieurs jours (corrections de son, de collisions, d'éditeur, puis un chapitre) coûte de plus
  en plus cher à chaque étape et devient plus lente. Quand elle déborde, elle est résumée, les détails se
  perdent, et il faut relire des fichiers pour les retrouver.
- **Relire pour se souvenir.** Sans document de référence, il fallait rouvrir les anciens chapitres pour
  retrouver la légende, le style des salles, les règles du moteur, les blocs déjà utilisés.
- **Un solveur qui prouve « faisable », pas « intéressant ».** Les salles étaient ajustées jusqu'à ce que
  le solveur passe. Ça pousse vers des salles simples, et chaque chapitre reprenait les mêmes 4–5 blocs
  (pics, glace, cristaux de dash, blocs rythmes).

## 2. La méthode

1. **Une nouvelle session par chapitre**, qui lit seulement : ce fichier, `src/game/worlds/asciiRooms.ts`
   (la légende) et une seule salle d'exemple. Jamais les autres chapitres en entier.
2. **Les faits viennent des scripts, pas de la lecture :**
   - `npx tsx scripts/block-usage.ts` : quels blocs chaque chapitre utilise, et lesquels aucun n'utilise ;
   - `npx tsx scripts/solve-rooms.ts <chapitre> <ids> --measure` : la salle est-elle faisable, quelles
     mécaniques le chemin utilise vraiment, et quelle précision elle demande (voir §4).
3. **Écrire le chapitre d'abord sur papier** (§5) : l'idée de chaque salle en une phrase, avant d'écrire une
   seule carte. Une salle sans idée claire est supprimée, pas remplie.
4. **Prouver chaque salle tout de suite** après l'avoir écrite, puis passer à la suivante. Un commit par
   chapitre, avec ses solutions enregistrées et ses tests.

## 3. Le principe de Celeste : peu de blocs, beaucoup d'idées

Un chapitre = **une mécanique principale nouvelle + une secondaire**, plus 2–3 blocs déjà connus pour les
mélanges. Pas plus. On épuise ce qu'un bloc sait faire avant d'en ajouter un autre.

Pour chaque bloc, chercher ses **verbes** avant de dessiner : qu'est-ce qu'il fait au joueur, et qu'est-ce
qu'on peut en détourner. Une salle = un verbe, ou deux verbes qui se rencontrent.

Structure d'un chapitre (12–13 salles) :

| Salles | Rôle |
|---|---|
| 1–2 | Présenter le bloc sans danger, puis avec un seul danger. |
| 3–5 | Trois variations : chacune ajoute **une** règle (direction, timing, enchaînement). |
| 6 | Le twist : le bloc fait quelque chose qu'on ne soupçonnait pas. |
| 7 | Respiration + histoire optionnelle. |
| 8–9 | La mécanique secondaire, seule puis contre la principale. |
| 10–11 | Mélanges avec un bloc ancien. |
| 12 | L'examen : tout, sans sol sûr au milieu. |
| 13 | La sortie (courte, spectaculaire, facile). |

Chaque salle peut cacher un **éclat sur un chemin plus dur** (comme les fraises) : le chemin principal reste
au niveau du chapitre, l'éclat est pour ceux qui veulent plus.

## 4. L'échelle de difficulté (mesurable)

| Niveau | Chapitres | Ce que ça veut dire | Tolérance ±2 images (`--measure`) |
|---|---|---|---|
| 4/10 | 1–4 | Un geste difficile par salle, du sol sûr entre deux. | ≥ 70 % |
| 5/10 | 5–6 | Deux gestes enchaînés, une mécanique par salle. | 55–70 % |
| **6/10** | **7** | 3–4 gestes enchaînés **sans toucher le sol**, deux mécaniques par salle dès la moitié du chapitre, un geste au timing serré par salle. | 35–55 % |
| 7/10 | plus tard | Enchaînements longs, lecture rapide, plusieurs chemins dont un seul tient. | 20–35 % |

Règles qui ne changent pas avec la difficulté :
- **Mourir coûte peu** : salles courtes, on réapparaît à l'entrée. Plus c'est dur, plus la salle est courte.
- **Pas de saut à l'aveugle** : tout ce qui tue est visible avant de s'engager.
- **Toujours vers la droite**, une salle = environ un écran (28×16).
- **Histoire légère** : une scène courte à l'ouverture du chapitre, le reste optionnel.
- **Une zone par chapitre** : le menu des chapitres et la caméra des sas reconnaissent un chapitre à sa
  zone. Un nouveau chapitre reçoit donc sa propre zone (thème dans `ZONES`, nom dans `i18nStrings`,
  ambiance dans `audio.ts` et `worldAmbience.ts`), comme la zone 6 de La Centrale.

## 5. Inventaire des blocs (à refaire avec `scripts/block-usage.ts`)

Déjà utilisés dans la campagne : pics, glace, crumble (passerelle), fissures, blocs rythmes, ressorts,
bumpers, cristaux de dash et de gravité, antigravité, turbines, tapis, plasma, sélecteurs, plateformes,
tourelles, blocs de rêve.

Jamais utilisés avant le chapitre 7 : **Conducteur Tesla**, **Mag-Grip**, portails, piston cryo, verre,
plateformes traversables, mémoire cinétique, eau, laser, porte à clé, pont, mur électrique. (Le chapitre 7
utilise le Tesla et le Mag-Grip ; le script donne toujours la liste à jour.)

Le solveur et les fils Tesla : sa boussole a deux couches (à pied / dans le courant). On n'entre dans le
courant que par un nœud, et monter dans le vide coûte cher, parce que Nova ne vole pas. Sans ça, il
s'acharne à sauter vers des endroits qu'il croit proches au lieu de prendre le fil.

Ordre proposé pour les prochains chapitres :

| Chapitre | Principale | Secondaire | Anciens blocs mélangés |
|---|---|---|---|
| 7 — La Centrale | Conducteur Tesla | Mag-Grip | pics, passerelles, blocs rythmes |
| 8 — Les Archives (énigmes) | sélecteurs | fissures | cristaux de dash, (Tesla, gravité à venir) |
| 9 — Labo Cryo | gel (eau, laser) | Piston cryo | glace, turbines, gravité |
| 10 — La Cathédrale | Portails (canaux) | Verre, mémoire cinétique | cristal de gravité, pics |
| 11 — L'Observatoire | Étoile (bloc nouveau) | Étoile mourante | sélecteurs, portails, rêve, rythme, Tesla, mémoire, gravité |
| 12 — Les Amarres | Grappin : crochet et balancier | Rail (chariot) | mur électrique, plateformes traversables, fissures, sélecteurs, portails, rêve, rythme, étoile mourante, gravité |

## 6. Fiche du chapitre 7 — La Centrale (difficulté 6/10)

**Tesla : ses verbes.** Un dash dans un nœud fait entrer Nova dans le courant ; elle file le long du fil,
**choisit sa direction aux croisements** (on tient la direction), **traverse la roche** si le fil y passe,
peut **sauter pour sortir n'importe où** (dash rendu), et au bout du fil elle **jaillit** dans la direction du
fil, dash rendu.

**Mag-Grip : ses verbes.** La colle **freine net** (vitesse limitée à 140), **raccourcit le saut** (~¾) et
**coupe l'élan** du vent et des tapis. C'est le contraire du Tesla : le Tesla lance, la colle arrête. On
s'en sert comme frein pour atterrir sur un petit palier, ou comme piège qui empêche de prendre de l'élan.

L'idée de chaque salle est écrite en tête de `src/game/worlds/centralRooms.ts`.

## 7. Chapitres d'énigmes : l'échelle « réflexion »

L'échelle du §4 mesure l'**exécution** (la précision des gestes). Un chapitre d'énigmes se mesure sur une
deuxième échelle, la **réflexion** : combien il faut chercher avant de voir la solution. Une salle résolue par
le solveur en 7 états est une salle d'apprentissage, pas une énigme.

Ce qu'est une vraie énigme ici :
- **La solution est une conséquence cachée de règles connues.** Aucune règle nouvelle : une idée que le
  joueur n'avait pas eue (un sélecteur se frappe aussi par en dessous ; un cristal se consomme même dash plein).
- **L'essai évident échoue, mais il apprend quelque chose.** Le réflexe (foncer, casser, sauter tout droit)
  mène à l'échec et montre pourquoi.
- **Peu d'éléments, beaucoup de combinaisons.** Deux ou trois objets visibles, pas un labyrinthe.
- **L'ordre compte**, et certaines actions sont définitives (un mur fissuré cassé).
- **Ressources comptées** : dashes, cristaux, charges de gravité. Exactement assez, jamais de rab.
- **Jamais les deux au maximum** : très dure à comprendre, facile à exécuter, et l'inverse.
- **Mourir n'efface pas la réflexion.** Salles courtes ; à la mort, sélecteurs, cristaux **et murs fissurés**
  reviennent comme à l'entrée (le moteur le fait depuis le chapitre 8), donc un mauvais choix n'est jamais
  un cul-de-sac.
- **Tout est visible**, pas de pixel caché.

Ce que Nova garde après un fil (le solveur s'en sert, donc une preuve doit en tenir compte) : un saut
(marge de saut gelée pendant le trajet), un wavedash, le dash, et un saut mural par mur proche. Une fin de
fil horizontale contre un sélecteur s'esquive en 2 images ; une fin verticale, non. Détails :
`docs/chapter8-progress.md`.

Comment le prouver (outils, pas impressions) :
- `npx tsx scripts/try-rooms.ts archives <salle> --path` : la salle se résout, et le nombre d'**états** dit
  combien la recherche a dû fouiller (des centaines ou des milliers pour une énigme, pas 10).
- `--variant=ligne:colonne:caractère,...` : on enlève la clé ou on joue l'essai naïf, et ça doit **échouer**.
  Exemple : sans le deuxième sélecteur, Le Sélecteur échoue en 40 000 états.
- Pour une ressource comptée, chaque variante « sans l'un des cristaux » doit échouer : gaspiller un cristal
  revient à ne pas l'avoir.

## 8. Fiche du chapitre 8 — Les Archives (énigmes)

Zone 7 (violet encre, lampes pâles). Principale : **les sélecteurs** (bascule à chaque contact, de n'importe
quel côté). Secondaire : **les murs fissurés** (définitifs dans la salle, reconstruits à la mort). Ressources :
cristaux de dash. L'idée de chaque salle est écrite en tête de `src/game/worlds/archivesRooms.ts`.

Idées pour les salles suivantes (à construire, une par une, avec la preuve ci-dessus) :
- **Le disjoncteur** (fait, salle 5) : chaque trajet Tesla qui finit contre un sélecteur le bascule ; la branche choisie au
  croisement décide de l'état à l'arrivée. L'ordre des trajets compte.
- **La gravité comptée** (fait, salle 4) : charges de gravité (cristaux violets) en nombre exact ; le cristal violet est ignoré
  tant qu'on tient une charge, donc il faut basculer **avant** de le toucher.
- **La parité** (faite, salle 6, en version plafond de sélecteurs) : un sélecteur dans un mur qu'on escalade bascule à chaque contact ; arriver en haut dans le
  bon état demande de compter ses touches.
- **Le chemin définitif** (fait, salle 7, en version ordre imposé) : casser le pont évident avant de frapper le sélecteur
  laisse Nova en bas devant une porte fermée, sans remontée possible.
- **La retombée** (faite, salle 8) : tomber sur un sélecteur le frappe, gravité inversée aussi ; des plafonds de
  sélecteurs hors de portée d'un saut, qu'on ne frappe qu'en basculant.
- **L'autre rive** (faite, salle 9) : le fil lance trop bas, la charge portée depuis le départ fait le reste
  (basculer en vol, tomber vers le haut, reprendre une charge en face pour redescendre).
- **La serrure du chapitre** : une porte finale qui demande ce qu'on a compris avant. Deux essais retirés (un
  couloir sous un plafond de sélecteurs fuit : voir docs/chapter8-progress.md) ; la bâtir plutôt sur des
  frappes qu'on ne peut ni éviter ni ajouter (bascules comptées par les cristaux) et sur le pont définitif.
- Plus tard : la couche électrique (interrupteurs, portes E, ponts) n'a encore jamais servi dans la campagne ;
  la vérifier en mode précision avant de s'en servir.

## 9. Fiche du chapitre 11 — L'Observatoire (visée : 8,5/10)

Zone 11. Principale : **l'étoile**, un bloc inventé pour ce chapitre (`src/game/simulation/orbit.ts`).

**Ses verbes.** Elle **attrape** Nova en l'air (à 1,6 bloc du centre), la **fait tourner** du côté où elle est
arrivée, à la vitesse où elle est arrivée, lui **rend son dash**, et la **lance** tout droit quand elle saute
(plus vite qu'elle ne tournait). Un dash la quitte dans la direction tenue. Un mur sur le cercle la renvoie dans
l'autre sens, un sélecteur est frappé, des pics tuent.

**L'étoile mourante** ne tient Nova que 0,9 s, puis s'éteint 3,5 s (ou jusqu'à l'essai suivant).

**Construire avec.** Laisser libres les trois cases autour de l'étoile : un mur à deux cases coupe le cercle.
Lâchée au bon moment, Nova retombe 5 à 5,5 blocs plus loin à la même hauteur, 3,9 blocs plus loin si elle monte
de 2 ; un dash en ajoute 2 à 3,5. Chaque salle est vérifiée deux fois : faisable, et infaisable sans son étoile.

L'idée de chaque salle est écrite en tête de `src/game/worlds/observatoryWorld.ts`.

## 10. Quinze salles au moins par chapitre

Les chapitres 1, 4, 5, 6, 7 et 8 sont passés à 15 salles (24 salles ajoutées, placées avant l'examen ou à la suite
de la salle dont elles prolongent l'idée). Leurs numéros suivent ceux d'avant : l'ordre de jeu est celui de la
liste, pas celui des numéros. Les salles ajoutées aux chapitres 1 et 4 ont aussi un trajet enregistré
(`scripts/solve-rooms.ts fall` et `zero`).

## 11. Fiche du chapitre 12 — Les Amarres (visée : 8,5/10)

Zone 10. Principale : **le grappin** (`src/game/simulation/grapple.ts`). L'ancre existait dans l'éditeur, mais la
campagne ne s'en servait pas, et elle ne savait que tirer. Un seul bouton (C, ou RB à la manette), deux ancres :

- **Le crochet** (jaune, rotation 0) tire Nova jusqu'à lui, puis la **lance dans l'axe de la corde**. L'endroit d'où
  elle tire décide où elle part : à plat, loin ; d'en dessous, vers le haut ; d'au-dessus, vers le bas. SAUT
  pendant la traction lâche tout de suite, dans le même axe.
- **Le balancier** (bleu, rotation 1) la garde au bout de la corde. La corde garde la **longueur** du départ. Gauche et
  droite poussent, SAUT lâche dans le sens de la flèche. Assez vite, il casse les murs fissurés.

Pour les deux : tirer rend le dash, un dash lâche la corde, un mur entre Nova et l'ancre empêche de tirer (ou coupe la
corde), et une ancre ne sert **qu'une fois par vol**. Avec `moveDist`, l'ancre roule sur un rail (aller-retour en 4 s).

**Construire avec.** Portée : 4,5 blocs. Un crochet tiré à plat fait retomber Nova environ 4 blocs après l'ancre, à la
même hauteur ; tiré à la verticale, il la monte de 2,7 blocs au-dessus de l'ancre. Un balancier lâché en montant la
porte 5 à 8 blocs après l'ancre. Chaque salle est vérifiée deux fois : faisable, et infaisable sans ses ancres.

L'idée de chaque salle est écrite en tête de `src/game/worlds/mooringsWorld.ts`. Le jeu finit maintenant là.

## 12. Chapitres 1 à 4 : un lieu par chapitre, une silhouette par salle

Ce sont les chapitres de la démo : c'est là que les joueurs décident de rester.

**L'image** (`renderer/scenery.ts`, `terrain.ts`, `landmarks.ts`, `outline.ts`)
- Le décor est une brume claire, les murs sont sombres avec un bord lumineux, Nova est blanche avec un contour
  sombre. On lit la salle d'un coup d'œil. Rien dans le décor n'est aussi sombre, aussi net ou aussi vif que ce qui se touche.
- Un lieu par chapitre : La Chute est un gouffre éclairé d'en haut, Le Labo une grande salle à verrières, Le Noyau une
  forge éclairée d'en bas, Point Zéro le dehors de la station, au-dessus d'une planète.
- Le rouge-rose des pics n'est utilisé par aucun décor.
- Un mur est une seule masse (claire près du bord, sombre au cœur), pas une pile de briques. Le bord lumineux est
  exactement la limite de ce qui bloque Nova.
- Certaines salles ont une chose dont on se souvient, derrière le jeu : la capsule de Nova, le géant pris dans la roche,
  le pendule, l'œil qui suit Nova, le four, le vaisseau abandonné.

**La forme des salles** (`worlds/protocolRooms.ts`)
- Une salle n'est pas un rectangle : plafond en marches, falaises creusées par-dessous, gouffres à fond inégal, socles
  hérissés, bassins dans les salles de repos.
- Ce qu'on sculpte ne touche pas à l'idée de la salle : avec un sol à la rangée 6, un saut ne monte pas au-dessus de la
  rangée 3, donc les rangées 1 et 2 sont libres ; le fond d'un gouffre aussi, puisque les pics y tuent déjà.
- Pas de poche fermée, pas de pic dont la pointe est dans un mur.
- Chaque salle des quatre chapitres a maintenant un trajet enregistré, rejoué par les tests :
  `npx tsx scripts/solve-rooms.ts fall|lab|core|zero`. Après avoir changé une salle, on compare aussi l'ancien trajet et la
  marge d'erreur (`--measure`) : une salle du début ne doit pas devenir plus dure parce qu'elle est plus belle.
