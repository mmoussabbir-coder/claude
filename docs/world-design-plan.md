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
| 8 | Portails (canaux) | Verre | Tesla, turbines |
| 9 | Piston cryo | Mémoire cinétique | glace, rêve |

## 6. Fiche du chapitre 7 — La Centrale (difficulté 6/10)

**Tesla : ses verbes.** Un dash dans un nœud fait entrer Nova dans le courant ; elle file le long du fil,
**choisit sa direction aux croisements** (on tient la direction), **traverse la roche** si le fil y passe,
peut **sauter pour sortir n'importe où** (dash rendu), et au bout du fil elle **jaillit** dans la direction du
fil, dash rendu.

**Mag-Grip : ses verbes.** La colle **freine net** (vitesse limitée à 140), **raccourcit le saut** (~¾) et
**coupe l'élan** du vent et des tapis. C'est le contraire du Tesla : le Tesla lance, la colle arrête. On
s'en sert comme frein pour atterrir sur un petit palier, ou comme piège qui empêche de prendre de l'élan.

L'idée de chaque salle est écrite en tête de `src/game/worlds/centralRooms.ts`.
