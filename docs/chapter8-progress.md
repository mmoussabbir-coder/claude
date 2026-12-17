# Chapitre 8 — Les Archives : où on en est (17 décembre, fin de journée)

## Ce qui est fait et marche
Chapitre jouable de bout en bout, branché après La Centrale, zone 7 à lui (violet encre, lampes pâles).
Neuf serrures et une salle de fin. Chacune est prouvée par le solveur : la salle se résout, et la variante
sans sa clé échoue.

| Salle | Idée clé | Preuve |
|---|---|---|
| 1 Le Sélecteur | un sélecteur bascule à chaque contact, aussi par en dessous : le frapper depuis le pont en dérivant vers la marche qu'il fait apparaître | 809 états ; sans le 2e sélecteur : échec |
| 2 Le Mur Porteur | le pilier fissuré est la seule marche ; foncer dedans (le réflexe) brûle le dash dont le gouffre a besoin | 21 825 états ; sans le pilier : échec |
| 3 Le Budget | un cristal de dash se consomme même dash plein : le 1er est sur l'arc du saut naturel, il faut dasher d'abord | 1 014 états ; sans l'un ou l'autre cristal : échec |
| 4 La Gravité Comptée | un cristal violet ignore Nova tant qu'elle tient une charge : basculer juste après le 1er, le 2e est sur la montée, seul moyen de redescendre du plafond | 5 231 états ; sans l'un ou l'autre : échec |
| 5 Le Disjoncteur | le sélecteur coiffe une niche dans la roche que seul le fil atteint : tenir haut au croisement, le bout du fil le frappe, et la frappe pose le pont de sortie. Tout droit, le fil jette Nova dans la fosse sous ce pont encore fantôme | 92 états ; sans le sélecteur : échec (40 000 états) |
| 6 La Parité | plafond de sélecteurs au-dessus de marches X X Y Y : chaque saut frappe le plafond, un dash non. Les traversées : dash, dash, saut, dash ; refaire deux fois le même geste fait tomber | 608 états ; plafond en roche : échec (40 000 états) |
| 7 Le Chemin Définitif | un pont fissuré au-dessus d'un puits, un sélecteur au bout du couloir du haut, sa porte X en bas. Casser le pont d'abord (le réflexe) : on tombe devant la porte fermée, et le puits (6 cases) est trop large pour remonter de mur en mur. Il faut frapper le sélecteur, puis casser | 16 états ; sans le sélecteur : échec ; pont cassé et Nova posée en bas : échec (40 000 états) |
| 8 La Retombée | tomber sur un sélecteur le frappe, gravité inversée aussi. Les seuls sélecteurs sont des plafonds hors de portée d'un saut : un au-dessus du départ, un après le pont. Basculer au départ (le réflexe : le cristal violet est là) fait tomber le pont ; il faut porter la charge de l'autre côté, basculer sous le plafond du fond, y prendre le 2e cristal et redescendre par la porte ouverte | 23 états ; sans le 2e cristal, sans celui du départ, plafond du fond en roche : échec (40 000 états chacune) ; tolérance ±2 images 93 % |
| 9 L'Autre Rive | le fil jette Nova au-dessus de la fosse, trop bas pour le rebord. La charge du départ sert de l'autre côté : basculer une fois lancée (ou sur le fil), tomber vers le haut sur le plafond d'en face, prendre son cristal et redescendre vers la sortie | 14 états ; sans l'un ou l'autre cristal : échec (40 000 états) ; tolérance ±2 images 100 % |
| 10 La Salle de Lecture | sortie, registre optionnel (N-0), carte « À SUIVRE » | — |

Les identifiants des salles 5 à 9 sont `pw_j6_disjoncteur`, `pw_j7_parite`, `pw_j8_chemin_definitif`, `pw_j9_chute` et
`pw_j10_autre_rive` : la salle de lecture garde `pw_j5_lecture`, pour ne pas casser une sauvegarde ou une modification faite dans le studio. L'ordre est
celui de la liste, pas celui des numéros.

Moteur : en mode précision, les murs fissurés cassés depuis l'ancre de la salle reviennent à la mort (comme
les sélecteurs et les cristaux). Sans ça, un mauvais choix bloquait la salle pour toujours.

Moteur (correction) : toucher un sélecteur le frappe même quand on touche aussi le bloc d'à côté. Avant, la
collision s'arrêtait au premier bloc plein rencontré (de haut en bas, de gauche à droite) : un sélecteur
sous un bloc de roche, touché en montant le long du mur, ne basculait pas. C'est ce qui arrivait au bond de
fin de fil (« mur devant »). Toutes les solutions enregistrées des autres chapitres rejouent à l'identique.

## Ce que le solveur a appris en construisant le Disjoncteur
Il a trouvé un passage dans chacune des cinq premières versions. Ce qu'il faut savoir avant de mettre un
sélecteur au bout d'un fil :
- **Fin de fil horizontale contre un sélecteur** : le bond la touche 2 images après la sortie. Un dash dans
  ces 2 images l'évite. Aucun joueur ne le fait, mais le solveur si : la preuve ne tient plus. Une fin de fil
  **verticale** (vers le haut, sélecteur au-dessus) frappe dès l'image de sortie : rien à esquiver.
- **Après la fin d'un fil, Nova a encore un saut** : la marge de saut (coyote) prise au sol avant le dash
  dans le nœud est gelée pendant le trajet. Avec elle : un saut, un wavedash (qui rend le dash) et un dash.
  Je ne l'ai pas retirée (ce serait changer les sensations du chapitre 7) : la salle doit en tenir compte.
- **Un mur près de l'arrivée sert de tremplin** (un saut mural, un seul par mur).
- Conclusion : la zone de sortie doit être **hors de portée sans la frappe**, quelle que soit la façon de
  voler. Ici : le pont est en haut, dans un tunnel d'une case, la frappe a lieu dans une niche que seul le
  fil atteint, et la fosse sous le pont est trop basse pour remonter.
- **Ne pas faire monter le monde** : la rangée la plus haute du monde compilé sert d'origine à tout le reste.
  Une salle plus haute que -147 décale tout, et les monte-charges de La Fonderie ne rejouent plus. La Parité
  commence donc en haut de sa carte et redescend vers la sortie.

Le Chemin Définitif : la première version avait un puits de 4 cases. Le solveur remontait de mur en mur
(un saut mural par mur, mais deux murs proches suffisent). À 6 cases, plus de remontée.

Outils : `try-rooms.ts archives <salle> --path --variant=ligne:col:char,...` (voir docs/world-design-plan.md §7).
`--max=N` (try-rooms et solve-rooms) agrandit la recherche : utile pour s'assurer qu'une variante échoue
pour de bon (recherche épuisée) et pas faute d'états.

## Ce que La Retombée et L'Autre Rive ont appris
- **La gravité passe d'une salle à l'autre.** Une sortie franchie la tête en bas met la salle suivante à
  l'envers (son ancre de retour aussi) : chaque sortie doit forcer la gravité normale. La Retombée finit par un
  couloir d'une case de haut sous des pics (7 cases : à 5, Nova glissait sous les pics en dashant),
  L'Autre Rive par une fosse où Nova renversée ne peut pas descendre.
- **Le pic `v` ne blesse que le haut de sa case** (40 px) : on peut passer dessous de justesse. Un couloir de
  pics doit être assez long pour qu'aucun dash ne le traverse.
- **Le solveur (score de la recherche)** : il comptait la charge de gravité en main comme un progrès, mais pas
  la bascule qui la dépense. Chaque bascule ressemblait à une perte, et la recherche préférait des sauts qui
  semblaient s'approcher. Il compte maintenant charges en main + bascules faites (×6) : La Retombée passe de
  « introuvable » à 23 états. À ×20, la recherche basculait tout de suite, le piège même de La Gravité
  Comptée, qui n'était plus résolue. À ×6, les quatre chapitres se résolvent comme avant (La Gravité
  Comptée en 10 461 états au lieu de 5 231), et les variantes de La Retombée et de L'Autre Rive échouent
  toujours. Les tests rejouent les solutions enregistrées, ils ne dépendent pas du score.
- **Déjà là avant** : `pw_i10_rythme` (La Centrale) n'est pas résolue avec un départ décalé de 80 images, avec
  l'ancien score comme avec le nouveau. Sa solution enregistrée (départ à 0) rejoue toujours.


## Pas vérifié
- Je n'ai pas joué ces salles à la main. Rendu vu en jeu pour la salle 1, et pour le Disjoncteur et la
  Parité (captures dans un navigateur sans écran : le trajet, la frappe, le pont qui apparaît, le premier
  saut de la Parité qui frappe le plafond, et pour le Chemin Définitif la frappe, la chute, la porte
  passée). La Retombée : vue en jeu (le départ, Nova la tête en bas sous le plafond du fond, le couloir de
  sortie). L'Autre Rive : pas vue en jeu, seulement rejouée par le solveur et par script.
- La Parité : sa réflexion reste locale (chaque traversée se décide seule). C'est une serrure de lecture,
  pas encore de calcul.
- Le Mur Porteur : un dash au sol ne casse que le bas du pilier ; le haut reste une marche utilisable. Le
  piège tient quand même : foncer dedans au bord du gouffre te fait tomber sans dash. L'ancien test qui
  devait le vérifier ne vérifiait rien (il passait sans rejouer de chemin). Le nouveau rejoue la solution :
  elle casse 2 cases du bas sur 4, et le pilier n'est jamais cassé en entier. La salle n'a pas changé.
- La Gravité Comptée : la fenêtre pour basculer est généreuse. Le piège pourrait être plus franc, avec un
  2e cristal qu'on traverse naturellement charge en main.

## Ce qui reste (salles suivantes, une par une, avec la preuve)
1. ~~Le disjoncteur~~ et ~~la parité~~ : faits (salles 5 et 6).
2. Pour une vraie parité « à compter », il faut des frappes **imposées** : un saut obligatoire (marche plus
   haute) qui frappe, et une marche suivante du même type, qui oblige à frapper deux fois (saut, puis dash
   vers le haut). Attention : sous un plafond à deux cases, un saut très court (2–3 images d'appui) monte
   d'une case sans toucher le plafond. Il faut un plafond à une case partout où la règle doit tenir.
3. ~~Le chemin définitif~~ : fait (salle 7), avec un ordre imposé plutôt que deux chemins.
4. **La serrure du chapitre** : pas encore. Deux essais aujourd'hui, retirés tous les deux (voir plus bas).
   Piste : la bâtir sur la gravité comptée et la chute (des frappes qu'on ne peut pas éviter ni ajouter, car
   chaque bascule coûte un cristal), plus le pont définitif.
5. Plus tard : la couche électrique (interrupteurs, portes E, ponts) n'a jamais servi en mode précision ; à
   vérifier avant de s'en servir.

## La serrure : deux essais retirés, ce qu'ils ont appris
Un couloir d'une case de haut sous un plafond de sélecteurs, puis un pont fissuré au-dessus d'une porte qui
veut un état précis.
- **Essai 1, des marches Y Y Y X séparées de trous de 2 cases** : la salle se résolvait (69 484 états) et le
  plafond en roche échouait pour de bon (recherche épuisée). Mais la solution passe chaque trou en dashant
  vers le haut juste au-dessus des pics, avec le délai de 0,28 s entre deux frappes à respecter : tolérance
  ±2 images 51 %, et le solveur ne la retrouve plus quand le départ est décalé de 80 images. Une épreuve de
  réflexes, pas de réflexion.
- **Essai 2, un sol continu de blocs Y puis X puis Y, un saut à chaque jointure** : lisible, mais dès qu'un
  bloc du sol est fantôme, le couloir fait deux cases de haut. Nova y fait de petits sauts sans toucher le
  plafond, et un wavedash (dash en piqué dans le creux, saut qui rend le dash) suivi d'un dash couvre environ
  7,4 cases. Le solveur traverse des tronçons de 4, 6, puis 7 cases sans une seule frappe. Il faudrait des
  tronçons de 8 et un couloir de 25 cases avec deux sauts dedans : ennuyeux.
- **Un sol neutre sous un plafond de sélecteurs laisse basculer à volonté** : chaque porte s'ouvre sur place,
  rien à compter. Une serrure « à compter » demande des frappes qu'on ne peut ni éviter ni ajouter.
- **Le bout vertical d'un fil frappe le plafond si on le parcourt normalement**, mais pas si on garde le
  saut appuyé jusqu'au bout (le solveur le fait). Le Disjoncteur n'en souffre pas (sauter la frappe ne fait
  que perdre), mais une salle qui compterait cette frappe ne peut pas s'y fier.
