# LA DOUBLURE (en anglais : UNDERSTUDY)

Document de travail : histoire, règles, plan, avancement. À relire avant chaque reprise.

## En une phrase
Tu es la doublure. Chaque fois que tu tombes, une autre entre en scène à ta place. Et derrière le décor, il y a ce que
personne ne te dit.

## Ce que le joueur fait
- Marcher puis courir, sauter, rebondir, ruée.
- **F : passer à l'envers du décor.** Nova ne bouge pas, c'est le monde qui change de côté. Certains blocs n'existent
  que devant, d'autres que derrière. Pareil pour des pointes et des ennemis. L'autre côté se devine en pointillé.
- Impossible de se retrouver dans un mur : si la place est prise, le décor refuse (toc) et rien ne se passe.
- **Les doublures tombées restent là.** Derrière le décor, on les voit assises à l'endroit où elles sont tombées.
  Elles applaudissent quand la suivante réussit. Au final, ce sont elles qui tiennent la corde.
- Au sol, elle part en marchant et prend sa course en une demi-seconde environ, de plus en plus vite (`src/game/simulation/stride.ts`). En l'air rien ne change : un saut sans élan va aussi loin qu'avant.
- À plusieurs, on reprend la partie où elle en est (pause, « Continuer à plusieurs d'ici »). Ce qu'on fait ensemble reste dans la sauvegarde ; une course ou un chapitre choisi pour jouer entre amis n'y touche pas.
- Fluidité : rien de grand ne se dessine d'un coup pendant qu'on joue. Ce qui vient (salle suivante, autre côté, chapitre d'après, sons du style suivant) se prépare par petits morceaux, et rien ne relit tout le monde à chaque image. Si l'ordinateur ne suit pas, `src/game/fluidity.ts` baisse la finesse de l'image.

## La vérité (ce que personne ne sait au début)
Tout le texte du jeu est dans `src/game/doublure/story.ts`. Rien ne doit contredire ce qui suit.

**Ce soir-là.** Le Contrepoids est un théâtre, dans une ville de port. Première de *La Traversée*. Dans la dernière scène,
la vedette, **Nova** (son vrai nom : **Suzanne**, 23 ans), traverse toute la salle sur une corde, de la scène à la porte
verte. Au milieu, elle regarde en bas, elle a trop peur, et **elle saute dans le grand rideau, sur le côté**. Au même
moment, la lumière s'éteint. Le public croit que c'est la fin de la pièce : il applaudit, et rentre chez lui, content.
Elle a honte. Elle part par la porte verte, avec une seule chaussure. Il est 23 h 10.

**Ce que les quatre ont cru.** La lumière revient, la corde est vide. Personne n'a osé regarder en bas. Chacun croit
qu'elle est tombée et que c'est sa faute, et aucun ne l'a jamais dit aux autres :
- **Falot** fumait en cachette ; il a cru au feu et baissé le rideau de fer, ce qui coupe la lumière.
- **Pélagie** avait fait la robe trop longue de deux doigts.
- **Anselme** tenait la corde, et l'a lâchée.
- **Miette** a écrit la pièce (sous le nom de son chat, B. Corvin) et a rayé « avec un filet ».

**Pourquoi la soirée dure.** Quand un théâtre ferme, on laisse une lampe allumée au milieu de la scène. Tant qu'elle brûle,
la soirée n'est pas finie. Anselme ne l'a jamais éteinte. **Un soir dedans = une année dehors.** Ils ont rejoué la pièce
28 fois sans Nova, en s'arrêtant avant la dernière scène ; puis ils ont posé la lampe sur un costume. **C'est toi.** Tu
joues les représentations 29 à 40.

**La seule chose magique, c'est la lampe.** Tout le reste s'explique. Un costume qu'elle éclaire se réveille ; loin d'elle, les
quatre s'endorment debout ; tant qu'elle brûle, la soirée recommence.

**Pourquoi on ne sort pas.** La sortie de la scène est peinte. La vraie est la porte verte, au fond de la salle ; elle ne
s'ouvre que de l'intérieur, et on n'y va que par la corde. Anselme fait tout recouvrir par le Colleur (« Dernière
demain »), parce qu'il a peur qu'une autre tombe. Les fils de la Doublure s'arrêtent au bord de la scène : elle ne peut pas y aller à pied.

**Ce que chacun refait.** Chacun recommence sur la Doublure la faute, ou la peur, de ce soir-là :
- **Falot** a peur de tout ce qui est allumé, dès le chapitre 1. Au chapitre 4, il voit la fumée du cirque, croit au feu, baisse
  le rideau de fer et ouvre l'eau : la même erreur, pour rien, une deuxième fois. C'est pour cela qu'il attaque.
- **Pélagie** recoud tout trois fois, même ce qui n'est pas décousu.
- **Anselme** retient : il cache la porte, fait recouvrir la vérité, raye la fin.
- **Miette** se cache derrière les répliques des autres.

**« Ma lampe, elle vient d'où ? »** La Doublure le demande au chapitre 1. « Du magasin » : on lui ment. La question revient aux
chapitres 7 et 8, où elle apprend que c'est la lampe d'Anselme. Personne ne le lui disait, de peur de ce qu'elle en ferait.

**Pourquoi elle enquête.** Au chapitre 4, elle apprend que la seule sortie passe par la corde de Nova. Il faut savoir pourquoi Nova
est tombée, pour passer sans tomber.

**Qui frappe.** Suzanne revient une fois par an, le même soir. Trois coups en arrivant, un de plus avant son train. Elle
glisse une carte sous la porte, signée S. Dedans, chacun croit que c'est un autre qui frappe.

## Ce qu'on apprend, dans l'ordre
| Ch. | Ce que tu veux | Ce que tu découvres |
|---|---|---|
| 1 | remplacer Nova pour un soir | le public est en carton, et ce sera « ce soir » demain aussi |
| 2 | savoir ce qu'a Nova | elle n'est pas malade : elle est tombée |
| 3 | savoir d'où elle est tombée | de la corde ; personne n'a regardé en bas |
| 4 | sortir | la rue est peinte ; la vraie porte est verte, et on n'y va que par la corde ; on y frappe |
| 5 | savoir qui a éteint | Falot |
| 6 | savoir qui était Nova | Suzanne, 23 ans ; la robe de Pélagie |
| 7 | parler à Anselme | il a lâché la corde ; il a laissé une lampe |
| 8 | savoir d'où vient sa lampe | un soir = un an ; la lampe, c'est toi |
| 9 | savoir comment finit la pièce | la dernière page est arrachée |
| 10 | trouver l'auteur | c'est Miette ; elle a rayé le filet |
| 11 | trouver la page | en bas, aucune trace de Nova ; le public a applaudi : il n'a vu tomber personne |
| 12 | traverser | c'est Suzanne qui frappe ; ce n'était la faute de personne |

## Les gens
- **La Doublure** (le joueur). Ne parle presque pas. Quand elle parle, c'est court, et ça touche juste.
- **Anselme**, régisseur, par l'interphone. Vouvoie. Précis, courtois, drôle sans le savoir, donne des « tops ».
  Ment en changeant de sujet. Au tout dernier moment, il tutoie.
- **Miette**, souffleuse, dans son trou. Chuchote. Au début elle ne parle qu'avec les répliques des autres, en
  précisant l'acte et la scène. La première phrase qui est à elle est une phrase importante.
- **Pélagie**, habilleuse. Tutoie tout le monde, coud en parlant, dit la vérité par accident.
- **Le brigadier Falot**, pompier de service. Récite le règlement, article par article. Il attaque par peur du feu (ch. 4), puis il aide.
- **Le Colleur**. Muet. Colle « DERNIÈRE DEMAIN » sur tout, y compris sur toi. Confrontation du ch. 8.
- **La Rature**. Le trait qui barre. Ce n'est pas quelqu'un, c'est la main d'Anselme qui corrige la fin. Confrontation du ch. 11.
- **Suzanne**, soixante-trois ans, un parapluie. On ne la connaît que par ses cartes, jusqu'à la porte.

## Règles d'écriture

- **On ne lit jamais en jouant.** Une conversation arrête le jeu, et chaque phrase attend le joueur. Seules exceptions : cinq
  cris de trois mots pendant la dernière traversée, et des remarques qui attendent qu'on soit à l'arrêt.
- Une question posée reçoit une réponse, tout de suite ou plus loin. Aucune devinette. Des mots simples, des phrases entières.
- Chaque chapitre a un but, dit au début, affiché sur son carton et dans la pause.
- **« Ce que je sais déjà »** : deux phrases, avec une image, avant chaque représentation à partir de la deuxième (`known`).
- **Le carnet** (menu pause, `doublure/notebook.ts`, `components/Notebook.tsx`) : le but, ce qu'on sait, et toutes les conversations.
- Qui parle est dans la salle, debout sur un vrai sol, des deux côtés du décor.
- On ne parle pas du temps passé dehors avant la carte postale du chapitre 8.
- Rien de religieux : ni croix (y compris une fenêtre, une porte ou une étoile qui en dessine une), ni mot, ni lieu, ni habit.
- Une blague avant chaque chose triste.

Tout cela est vérifié par `doublure/story.test.ts`.

## Les trois actes, douze représentations
Chaque chapitre est une représentation (dehors, une année). Il s'ouvre sur les trois coups.

| N° | Repr. | Titre | Lieu, style | Idée de jeu |
|---|---|---|---|---|
| 1 | 29e | La Scène | théâtre | saut, murs, ruée, l'envers |
| 2 | 30e | Les Dessous | théâtre | rythme, ressorts, trappes |
| 3 | 31e | Les Cintres | théâtre | contrepoids (gravité) |
| 4 | 32e | Les Vols | théâtre | apesanteur, vent |
| 5 | 33e | L'Imprimerie | affiche | tapis, encre rouge |
| 6 | 34e | Les Palissades | affiche | papier qu'on traverse en ruée |
| 7 | 35e | Les Enseignes | affiche | fils électriques |
| 8 | 36e | Le Guichet | affiche | interrupteurs |
| 9 | 37e | La Marge | encre | le buvard (gel) |
| 10 | 38e | Les Renvois | encre | portails (*, ¶, §) |
| 11 | 39e | Les Astérisques | encre | étoiles |
| 12 | 40e | La Corde | encre, puis tout | la corde (grappin) |

Confrontations (`simulation/duels.ts`, `simulation/duelActs.ts`), chacune gagnée à sa manière :

| Ch. | Salle | Qui | Comment on gagne |
|---|---|---|---|
| 2 | `pw_d56_lapin` | Le lapin à ressort, attiré par la lampe | Le faire retomber dans son chapeau (4 fois) |
| 4 | `pw_f57_falot` | Falot et sa lance | Lui faire arroser les machines à fumée (6) |
| 6 | `pw_h55_machine` | La machine à coudre de Pélagie | Aiguille coincée : ruée à travers le fil (5) |
| 7 | `pw_i55_treuils` | Les treuils d'Anselme | Faire passer les ciseaux dans le fil qui tire (5) |
| 8 | `pw_j54_colleur` | Le Colleur | Regarder par-derrière sous quelle affiche il est, la déchirer (4) |
| 10 | `pw_l55_corvin` | Corvin, le chat d'encre | L'approcher sans bouger quand il regarde (4) |
| 11 | `pw_m52_rature` | La Rature | Sauver la dernière phrase, mot par mot |

À la moitié, une chute ne reprend plus tout.

## La fin
La Doublure traverse la salle, de la scène à la porte. Les quatre tiennent la corde, avec **tous les costumes tombés pendant
la partie** : plus on est tombé, plus ils sont nombreux. La porte s'ouvre : une dame avec un parapluie. Elle raconte.

Le choix : **à droite**, la lampe s'éteint et tout le monde sort, il fait jour ; **à gauche**, une dernière représentation,
avec Suzanne au rang A, puis on éteint.

Après : Suzanne a rallumé la lampe. Une carte est arrivée de Trieste, d'un autre théâtre fermé où il y a de la lumière sous
la porte. Train de 23 h 10. **C'est la suite du jeu.**

Les douze cartes de S. (une par chapitre, bien cachées) sont dans `doublure/cards.ts`.

## Ce que les billets achètent : la loge

Les billets trouvés dans les salles s'échangent dans **la loge**, ouverte depuis l'écran titre (`doublure/wardrobe.ts`,
`components/DressingRoom.tsx`, dessins dans `renderer/costumes.ts`). Recommencer une partie ne reprend rien.

- **Huit costumes**, dessinés une fois et portés par les trois Nova : le casque de Falot (6 billets), la pelote (14), le
  chapeau du colleur (24), la mite (36), le critique, dont le masque pleure derrière le décor (48), la reine du deuxième
  acte (62), le costume de Suzanne (80), et la vedette, pour les douze rappels. Un costume ne change que l'allure. À
  plusieurs, chacun garde sa marque : pas de costume.
- **Douze rappels** (`doublure/encores.ts`) : une salle très dure par chapitre, sans point de reprise, avec tout ce que le
  chapitre a appris. Un rappel s'ouvre quand tous les billets de son chapitre sont trouvés. Il se joue à part : la partie en
  cours n'est pas touchée. Chaque rappel est traversé par un chemin enregistré (`encoreSolutions.json`, `encores.test.ts`).

## Les bêtes du décor

La mite, le sac (tampon, bouteille), les ciseaux, la tache, et dans les chapitres 9 à 12 deux bêtes qui vivent des deux côtés :
**l'aiguille**, qui coud à travers le décor et change de face à chaque point, et **le masque**, une face de chaque
côté : qui reste devant lui le réveille, et il mord ; tourne le décor, il se rendort (`simulation/critters.ts`, `renderer/critters.ts`).

## Le chapitre 1, refait (le modèle pour les onze autres)

Ce qui a changé, et qu'il faudra faire aux autres chapitres :

- **Un seul personnage, trois styles** : abat-jour sur la tête, visage éclairé avec deux yeux, clé dans le dos. À l'encre,
  le fil électrique et sa prise ; sur l'affiche, l'abat-jour bleu. Tout part de `Eyes` et `paintShade` (`theatre/puppet.ts`).
  Il retombe, tourne comme une feuille de papier, remonte sa clé quand on attend, regarde qui parle (`renderer/acting.ts`).
  Rien de tout cela ne change le jeu : seulement le dessin.
- **Les gens sont dans les salles** (`doublure/residents.ts`, `renderer/residents.ts`) : Pélagie tourne la manivelle, Falot
  court dans son couloir de portes, Miette sort de sa trappe, le pavillon d'Anselme tremble quand il parle. Ils sursautent à
  une ruée et s'inquiètent d'une chute. La carte de texte se pose à côté de celui qui parle.
- **Chaque salle montre un lieu** (`theatre/scenes1.ts`, `theatre/finish.ts`) : une place, un jardin peint, un vestiaire...
- **Des voix différentes** : Miette chuchote, Falot récite son règlement, Pélagie tutoie, Anselme vouvoie.
  Une réplique finie par « — » est coupée par la suivante. `feel` donne l'humeur du visage. Moitié moins de texte.
- **Une salle dont on se souvient** : « La tempête » (`pw_c65_tempete`), une traversée de la scène en barque de carton,
  L'INSUBMERSIBLE, entre les vagues de bois et une baleine peinte. La barque est un `zip_track` avec `moveSpeed`.

## Le chapitre 2, refait sur le même modèle

- **Chaque salle est une réserve sous la scène** (`scenes2.ts`) : les trappes, la fosse d'orchestre et son métronome, l'horloger, le magasin des magiciens, les lits des derniers actes, le puits où on range les lunes, la garde-robe et ses mites, la salle de répétition, l'armurerie, les cuivres, la cuisine de la cantine, la chaudière, la machine.
- **La salle dont on se souvient : la maison coupée en deux** (`pw_d55_maison`). Un monte-plats traverse six étages, et chaque plancher n'est là que d'un côté du décor. En montant, on voit comment les gens vivent : la cuisine de Miette, la chambre de Falot, la salle de bains, l'atelier de Pélagie, puis un dortoir avec un lit 29 et un lit 30. Le lit 30 est fait.
- **Entre deux décors pend un rideau de coulisse** (`legs.ts`), comme dans un vrai théâtre : l'image ne change plus d'un coup.
- **Les décors sont peints par un ouvrier à part** (`painter.ts`, `paintWorker.ts`), pendant qu'on joue. Une page qui ne peut pas avoir d'ouvrier les peint elle-même, petit bout par petit bout.

## Le chapitre 3, refait sur le même modèle

- **Les cintres sont l'endroit où un théâtre range son ciel** (`scenes3.ts`) : les cordes et leurs sacs, les toits, un salon accroché à l'envers (à l'endroit pour qui tombe au plafond), la cour et ses voisins, la réserve de nuages, la volière, le vent et le tonnerre à la main, l'intérieur de l'horloge arrêtée à 23 h 10, les pays roulés sur leurs perches, le filet à neige, le grenier sous les draps, et la salle vue de tout en haut.
- **La salle dont on se souvient : le tour du ciel** (`pw_e57_ballon`). On monte dans la nacelle d'un ballon qui traverse une journée entière, du matin à la nuit. Quand un mur bouche la route, on tombe au plafond avec un contrepoids, on court au-dessus, et un autre contrepoids fait retomber dans la nacelle, qui a continué sans nous. C'est un `zip_track` avec `craft: 'balloon'` ; sa toile passe derrière les murs (`renderer/boat.ts`).
- Ce que les chapitres 2, 3 et 4 ont en commun est dans `theatre/shelf.ts`.

## Le chapitre 4, refait sur le même modèle

- **Elle veut sortir, et le théâtre n'a que des voyages à proposer** (`scenes4.ts`) : le hangar des machines volantes, le fond de la mer, le voyage dans la Lune, la plage et ses cerfs-volants, la fête foraine, la nuit des lanternes, le phare, les quatre saisons (une par compartiment), l'avenue où le vent emporte les chapeaux, les parapluies sous la pluie, le chapiteau, le couloir d'évacuation, la caserne de Falot, et une rue qui est peinte elle aussi (au bout à droite, la toile se décolle).
- **La salle dont on se souvient : les trapèzes** (`pw_f56_trapeze`). Quatre `plat_arc` avec `craft: 'trapeze'` et une `phase` (0 à 6,3) ; un saut garde l'élan du trapèze. Deux panneaux obligent à changer de face en plein balancement. En bas, un vrai filet : une rangée de 8 tremplins ou plus se dessine en filet (`drawNetTile`), et des planches ramènent en haut. C'est là que Nova demande s'il y en avait un sous la corde.
- Le parcours enregistré de cette salle part de l'horloge à zéro : pour le rejouer dans le vrai jeu, remettre `worldTime` à 0.
- Nouvelle finition de murs : `tent` (toile rayée).

## Plan de travail
- [x] A. Moteur : l'envers (tuiles, touche, solveur, éditeur, dessin dans les trois styles)
- [x] B. Répliques pendant le jeu, trois coups, cartons de chapitre
- [x] C. Chapitre 1 neuf, doublures assises, premier envers, premiers ennemis
- [x] D. Nom, menu, texte partout
- [x] E. Chapitres 2 à 12 : garder les meilleures salles, en faire avec l'envers, nouveau texte
- [x] F. Boss : Falot, le Colleur, la Rature. Le final.
- [x] G. Ennemis : la mite (la ruée la brûle et revient), le sac (tampon, encrier), les ciseaux (tremplin quand ils
  sont plantés), le pâté (saute quand on saute) ; les poursuites. Les anciens ennemis ne sont dans aucune salle du jeu.
- [x] H. Billets et cartes : ce qu'ils ouvrent
- [x] I. Musique : le motif des trois coups
- [x] J. Tests, versions jouables, compte rendu honnête

La version à envoyer aux amis est décrite dans `docs/amis.md`.

L'ancien jeu (Gravity Protocol, 204 salles) reste entier sur la branche `main`.

## Les images de l'histoire : un théâtre de papier éclairé par derrière

- **Une seule règle** (`renderer/scenes/cut.ts`) : des feuilles de carton découpées, l'une derrière l'autre. Loin, le carton laisse passer la lumière ; près, il est noir. Personne n'a de visage peint. Seules choses qui ont leur couleur : la lampe, et ce qui est rouge.
- **Les gens** (`scenes/figures.ts`) : de profil, reconnaissables à leur silhouette ; articulés (tête, mâchoire, bras, jambes). `figure` les montre en pied, `head` de près (aussi pour les portraits des dialogues, `cutscene/FolkPortrait.tsx`), `walker` est Suzanne à vingt-trois ans.
- **La salle, le velours, les planches** : `scenes/house.ts`. `plane` donne la profondeur : ce qui est loin bouge moins.
- **Sans arrêt entre deux plans** : `prepareTableau` peint les couches d'avance, une à la fois. Un nouveau plan dans un film s'ajoute à `SHOTS` (`tableaux.ts`). Les bruits suivent les secondes : `scenes/cues.ts`.
- **Entre deux décors** (`theatre/legs.ts`) : le velours reste dessiné tant qu'un morceau est à l'écran, même quand la salle voisine en est sortie.

