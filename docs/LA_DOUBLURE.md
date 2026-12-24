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
Le Contrepoids est un théâtre, dans une ville de port. Il y a quarante ans, le soir de la première de *La Traversée*,
la vedette, **Nova**, devait traverser la salle sur une corde, au-dessus du public. Au milieu, noir complet, un cri,
la corde est vide. On baisse le rideau. Personne n'est allé voir.

Ce soir-là, personne n'a éteint **la servante** : la lampe qu'on laisse allumée au milieu de la scène quand tout le
monde est parti. Tant qu'elle brûle, la soirée n'est pas finie. Alors, dedans, c'est toujours le même soir. On
rejoue, pour arriver au bout de la traversée, pour que la chute n'ait pas eu lieu. Dehors, une année passe à chaque
représentation.

Chacun croit que c'est sa faute, et personne n'en a jamais parlé :
- **Anselme** tenait la corde. Ses mains ont glissé.
- **Falot** a senti le brûlé et baissé le rideau de fer. Fausse alerte.
- **Miette** a écrit la traversée sans filet, parce que c'était plus beau.
- **Pélagie** avait cousu la robe trop longue de deux doigts.

La vérité : **Nova a sauté.** Elle avait le vertige, elle a eu peur, elle est tombée dans les pendrillons et elle est
partie par la porte des artistes, prendre le train de 23 h 10. Elle s'appelle Suzanne. Elle est revenue s'excuser le
lendemain : porte close. Depuis, elle revient chaque année, le même soir, et elle frappe. **Trois coups.**

Dedans, tout le monde croit que ce sont les trois coups d'Anselme, ceux qui lancent le spectacle.

Et toi ? Les marionnettes changent. La lampe sur leur tête, jamais. **Tu n'as jamais été une doublure. Tu es la
servante, la lampe.** C'est toi qui tiens la soirée allumée.

## Les retournements, dans l'ordre
1. **Fin du ch. 1** : tu ne remplaces pas Nova « juste pour ce soir ». Derrière le rideau : le public est en carton,
   et dans le magasin il y a des dizaines de toi, pendues, avec un numéro.
2. **Ch. 3** : on ne dit jamais le mot « corde » dans un théâtre, ça porte malheur (c'est drôle, on paie une
   amende). Puis on comprend pourquoi, ici, personne ne le dit vraiment.
3. **Fin de l'acte I (ch. 4)** : tu sors enfin. La rue est peinte. Quelqu'un a construit un dehors.
4. **Acte II** : quatre aveux. Chacun, seul avec toi, avoue que c'est lui. Ils ne peuvent pas tous avoir raison.
5. **Fin de l'acte II (ch. 8)** : Falot ne chassait pas les doublures. Il chassait la flamme. Tu es la lampe.
6. **Acte III** : l'auteur célèbre, « B. Corvin », n'existe pas. C'est Miette, la souffleuse. Et elle a arraché la
   dernière page, parce qu'elle disait : *la lampe s'éteint*.
7. **Final** : Anselme n'a jamais frappé les trois coups. « Je n'ai plus de bâton depuis quarante ans. » Alors qui
   frappe ?

Indices semés : les coups sont plus lents à chaque chapitre (elle vieillit), au dernier on entend une canne. Les
mites viennent toujours vers toi. Les gens dorment tant que ta lumière ne les touche pas. Les cartes glissées sous la
porte sont signées S.

## Les gens
- **La Doublure** (le joueur). Ne parle presque pas. Quand elle parle, c'est court, et ça touche juste.
- **Anselme**, régisseur, par l'interphone. Vouvoie. Précis, courtois, drôle sans le savoir, donne des « tops ».
  Ment en changeant de sujet. Au tout dernier moment, il tutoie.
- **Miette**, souffleuse, dans son trou. Chuchote. Au début elle ne parle qu'avec les répliques des autres, en
  précisant l'acte et la scène. La première phrase qui est à elle est une phrase importante.
- **Pélagie**, habilleuse. Tutoie tout le monde, coud en parlant, dit la vérité par accident.
- **Le brigadier Falot**, pompier de service. Récite le règlement, article par article. Premier boss, puis allié.
- **Le Colleur**. Muet. Colle « DERNIÈRE DEMAIN » sur tout, y compris sur toi. Deuxième boss.
- **La Rature**. Le trait qui barre. Ce n'est pas quelqu'un, c'est la main d'Anselme qui corrige la fin. 3e boss.
- **Suzanne**, soixante-trois ans, un parapluie. On ne la connaît que par ses cartes, jusqu'à la porte.

## Règles d'écriture

- Rien de religieux : ni croix (y compris une fenêtre, une porte ou une étoile qui en dessine une), ni mot, ni lieu.
- Des objets, pas des idées : une bobine, une amende, un train, une chaussure. Jamais « mémoire », « écho »,
  « destin », « éternité ».
- Une réplique = une ligne, parfois deux. On ne s'arrête presque jamais de jouer pour lire.
- Les gens ne répondent pas à la question. Ils parlent d'autre chose, et c'est comme ça qu'on comprend.
- Une blague avant chaque chose triste.
- Rien n'est expliqué deux fois.

## Les trois actes, douze représentations
Chaque chapitre est une représentation (dehors, une année). Il s'ouvre sur les trois coups.

| N° | Repr. | Titre | Lieu, style | Idée de jeu | Ce qui se passe |
|---|---|---|---|---|---|
| 1 | 29e | La Scène | théâtre | saut, murs, ruée, l'envers | « Juste pour ce soir. » Le public est en carton. |
| 2 | 30e | Les Dessous | théâtre | rythme, ressorts, trappes | Pélagie recoud. Pourquoi y a-t-il un numéro ? |
| 3 | 31e | Les Cintres | théâtre | contrepoids (gravité) | Le mot interdit. |
| 4 | 32e | Les Vols | théâtre | apesanteur, vent | La sortie. **Boss : Falot.** La rue est peinte. |
| 5 | 33e | L'Imprimerie | affiche | tapis, encre rouge | Aveu de Falot. |
| 6 | 34e | Les Palissades | affiche | papier qu'on traverse en ruée | Aveu de Pélagie. |
| 7 | 35e | Les Enseignes | affiche | fils électriques | Aveu d'Anselme. |
| 8 | 36e | Le Guichet | affiche | interrupteurs | **Boss : le Colleur.** Tu es la lampe. |
| 9 | 37e | La Marge | encre | le buvard (gel) | Qui est B. Corvin ? |
| 10 | 38e | Les Renvois | encre | portails (*, ¶, §) | Aveu de Miette. |
| 11 | 39e | Les Astérisques | encre | étoiles | La page arrachée. **Boss : la Rature.** |
| 12 | 40e | La Corde | encre, puis tout | la corde (grappin) | La traversée. La porte. |

## La fin
La Doublure traverse la salle dans l'autre sens, de la scène à la porte, en tirant la corde. Tout le monde tire :
Anselme, Falot, Miette, Pélagie, et **toutes les doublures tombées pendant la partie** (« 214 doublures tiennent la
corde »). Plus on est tombé, plus elles sont nombreuses. Le mot est enfin dit : « Tenez la corde ! »

La porte s'ouvre. Il pleut. Une dame avec un parapluie, la main levée pour frapper.

Le choix : **éteindre** (la soirée finit, ils sortent, il fait jour, quarante ans ont passé) ou **rester allumée**
(41e représentation, avec enfin une vraie spectatrice).

Avec les douze cartes : Suzanne emporte la lampe. Au dos de la dernière, une adresse : un théâtre fermé depuis trente
et un ans, à Trieste. « On voit de la lumière dessous la porte. » Train de 23 h 10. **C'est la suite du jeu.**

## Les cartes de S. (une par chapitre, bien cachées)
1. « Il pleuvait, j'ai cru entendre de la musique. J'ai dû rêver. Bonne représentation. S. »
2. « J'apprends à nager à des gens qui ont peur de l'eau. C'est un bon métier. On ne pousse personne. S. »
3. « Le facteur dit que le théâtre est fermé. Je lui ai dit que non, il y a de la lumière sous la porte. S. »
4. « Cette année j'ai failli ne pas venir. Et puis j'étais déjà dans le train. S. »
5. « Ma fille m'a demandé ce que je faisais avant. J'ai dit : de l'équilibre. S. »
6. « On a repeint la gare. Votre porte est toujours verte. S. »
7. « Je frappe moins fort, c'est l'épaule. Ne croyez pas que je me lasse. S. »
8. « Un monsieur m'a dit de laisser tomber. Je lui ai répondu que justement. S. »
9. « J'ai retrouvé une chaussure. L'autre doit être chez vous. S. »
10. « Je ne sais pas ce que je dirai si on ouvre. J'ai préparé trois phrases, elles sont toutes mauvaises. S. »
11. « Le médecin veut que je prenne une canne. Au moins, ça fait un bon bruit sur une porte. S. »
12. « C'est la quarantième. Après, j'arrête, je me le suis promis. Je me le promets tous les ans. S. »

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
- **Des voix différentes** : Miette écrit à la main et ne finit pas ses phrases, Falot récite, Pélagie tutoie, Anselme vouvoie.
  Une réplique finie par « — » est coupée par la suivante. `feel` donne l'humeur du visage. Moitié moins de texte.
- **Une salle dont on se souvient** : « La tempête » (`pw_c65_tempete`), une traversée de la scène en barque de carton,
  L'INSUBMERSIBLE, entre les vagues de bois et une baleine peinte. La barque est un `zip_track` avec `moveSpeed`.

## Le chapitre 2, refait sur le même modèle

- **Chaque salle est une réserve sous la scène** (`scenes2.ts`) : les trappes, la fosse d'orchestre et son métronome, l'horloger, le magasin des magiciens, les lits des derniers actes, le puits où on range les lunes, la garde-robe et ses mites, la salle de répétition, l'armurerie, les cuivres, la cuisine de la cantine, la chaudière, la machine.
- **La salle dont on se souvient : la maison coupée en deux** (`pw_d55_maison`). Un monte-plats traverse six étages, et chaque plancher n'est là que d'un côté du décor. En montant, on voit comment les gens vivent : la cuisine de Miette, la chambre de Falot, la salle de bains, l'atelier de Pélagie, puis un dortoir avec un lit 29 et un lit 30. Le lit 30 est fait.
- **Entre deux décors pend un rideau de coulisse** (`legs.ts`), comme dans un vrai théâtre : l'image ne change plus d'un coup.
- **Les décors sont peints par un ouvrier à part** (`painter.ts`, `paintWorker.ts`), pendant qu'on joue. Une page qui ne peut pas avoir d'ouvrier les peint elle-même, petit bout par petit bout.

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

