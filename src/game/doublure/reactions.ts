// What the people of the theatre say about what the player does. Each remark is said once in a save; the story
// scenes always go first. Pure: the overlay (components/Asides.tsx) asks, this answers.

import type { CutsceneSpeakerId } from '../types';

type Text = readonly [string, string];
export type Moment = 'fall' | 'room' | 'turn' | 'refused' | 'idle' | 'fast' | 'ticket' | 'card';
type Said = { who: CutsceneSpeakerId; text: Text };

interface Remark {
  id: string;
  on: Moment;
  /** Falls since the beginning (fall), falls in this room (room), times the world turned (turn), and so on. */
  at: number;
  /** Chapters it belongs to. */
  from?: number;
  to?: number;
  say: readonly Said[];
}

const a = (fr: string, en: string): Said => ({ who: 'anselme', text: [fr, en] });
const m = (fr: string, en: string): Said => ({ who: 'miette', text: [fr, en] });
const p = (fr: string, en: string): Said => ({ who: 'pelagie', text: [fr, en] });
const f = (fr: string, en: string): Said => ({ who: 'falot', text: [fr, en] });

export const REMARKS: readonly Remark[] = [
  // Falls, counted since the first one.
  { id: 'fall1', on: 'fall', at: 1, say: [a('Ce n’est rien. Doublure suivante.', 'No matter. Next understudy.')] },
  { id: 'fall2', on: 'fall', at: 2, say: [a('Même taille, même lampe. Le public n’y voit que du feu.', 'Same height, same lamp. The audience never notices.')] },
  { id: 'fall5', on: 'fall', at: 5, say: [a('Cinq. Je note, c’est tout. Je note toujours.', 'Five. I am only writing it down. I always write it down.')] },
  { id: 'fall9', on: 'fall', at: 9, say: [p('Essaie de tomber à plat. Je recouds mieux le plat.', 'Try to land flat. Flat is easier to sew.')] },
  { id: 'fall15', on: 'fall', at: 15, say: [a('J’ai connu une doublure qui n’est jamais tombée. Elle était en congé.', 'I knew an understudy who never fell. She was on leave.')] },
  { id: 'fall24', on: 'fall', at: 24, say: [m('Vingt-quatre. J’ai perdu un crayon au même endroit.', 'Twenty-four. I lost a pencil in that very spot.')] },
  { id: 'fall35', on: 'fall', at: 35, from: 2, say: [p('Il me reste du fil. Il me reste toujours du fil, d’ailleurs. C’est bizarre, non ?', 'I still have thread. I always still have thread, come to think of it. Odd, isn’t it?')] },
  { id: 'fall50', on: 'fall', at: 50, say: [a('Cinquante. Il y a une petite cérémonie, d’habitude. Je vous la raconterai.', 'Fifty. There is usually a small ceremony. I will tell you about it.')] },
  { id: 'fall70', on: 'fall', at: 70, from: 3, say: [f('Article 31 : tout ce qui tombe doit être ramassé. Je suis débordé.', 'Article 31: whatever falls must be picked up. I am swamped.')] },
  { id: 'fall100', on: 'fall', at: 100, say: [a('Cent.', 'One hundred.'), a('Vous savez, on ne les compte pas pour vous faire honte. On les compte pour n’en oublier aucune.', 'You know, we do not count them to shame you. We count them so that none is forgotten.')] },
  { id: 'fall140', on: 'fall', at: 140, from: 5, say: [m('Elles ne sont pas parties, tu sais. Celles d’avant. Passe derrière, tu verras.', 'They are not gone, you know. The ones before. Go behind, you will see.')] },
  { id: 'fall200', on: 'fall', at: 200, from: 5, say: [a('Deux cents doublures. Aucun théâtre au monde n’a une troupe pareille.', 'Two hundred understudies. No theatre in the world has a company like it.')] },
  { id: 'fall300', on: 'fall', at: 300, from: 7, say: [p('Trois cents robes. Et pas une qui soit à la bonne longueur.', 'Three hundred dresses. And not one the right length.')] },
  { id: 'fall450', on: 'fall', at: 450, from: 8, say: [a('Je n’ai plus de place dans le registre. J’écris dans la marge.', 'The register is full. I am writing in the margin.')] },

  // Falls in one room: somebody lends a hand. These come back in no order, one per hard room.
  { id: 'room1', on: 'room', at: 7, say: [m('Acte I, scène 2 : « Doucement. La nuit est longue. » … C’est pour toi que je lis.', 'Act I, scene 2: “Gently. The night is long.” … I am reading it for you.')] },
  { id: 'room2', on: 'room', at: 8, say: [a('Regardez d’abord. Le décor ne bouge pas tant que vous ne bougez pas. Enfin, presque.', 'Look first. The set does not move until you do. Well, almost.')] },
  { id: 'room3', on: 'room', at: 9, from: 2, say: [p('Respire. Moi, quand le fil casse, je fais un thé.', 'Breathe. When my thread snaps, I make tea.')] },
  { id: 'room4', on: 'room', at: 10, from: 2, say: [m('La réplique, c’est « encore ». Tout le rôle tient là-dedans.', 'The line is “again”. The whole part is in that word.')] },
  { id: 'room5', on: 'room', at: 10, from: 3, say: [a('Entre nous, ce tableau-là, tout le monde l’a raté. Même elle, aux répétitions.', 'Between us, everybody missed this scene. Even she did, in rehearsal.')] },
  { id: 'room6', on: 'room', at: 12, from: 5, say: [f('Je ne suis pas censé encourager. Il y a un article. Allez, courage.', 'I am not supposed to cheer. There is an article. Go on, now.')] },
  { id: 'room7', on: 'room', at: 14, from: 5, say: [p('Je t’ai mis un point de plus à la manche. Ça ne sert à rien, mais c’est bleu.', 'I put one more stitch in your sleeve. It does nothing, but it is blue.')] },
  { id: 'room8', on: 'room', at: 16, from: 8, say: [m('Je pourrais te souffler la solution. Mais je ne la connais pas, j’ai écrit ça un dimanche.', 'I could whisper you the answer. But I do not know it, I wrote this on a Sunday.')] },

  // Turning the world.
  { id: 'turn12', on: 'turn', at: 12, say: [m('Tu vas derrière comme on va à la cave. Tu n’as pas peur ?', 'You go behind the way people go to the cellar. Are you not afraid?')] },
  { id: 'turn60', on: 'turn', at: 60, from: 2, say: [a('Je sens un courant d’air. Vous touchez au décor ?', 'I feel a draught. Are you touching the set?')] },
  { id: 'turn200', on: 'turn', at: 200, from: 4, say: [m('Quarante ans que je regarde le même côté. Raconte-moi l’autre.', 'Forty years I have been looking at the same side. Tell me about the other.')] },
  { id: 'refused1', on: 'refused', at: 1, say: [a('Toc. Cela veut dire « occupé ». Poussez-vous un peu.', 'Knock. It means “taken”. Move along a little.')] },
  { id: 'refused15', on: 'refused', at: 15, from: 2, say: [m('Il y a quelqu’un, là. Ou quelque chose. C’est souvent pareil, ici.', 'There is somebody there. Or something. Here it is often the same.')] },

  // Standing still.
  { id: 'idle1', on: 'idle', at: 1, say: [a('Un silence. Très bien. Le public adore les silences.', 'A pause. Very good. The audience loves a pause.')] },
  { id: 'idle2', on: 'idle', at: 2, from: 2, say: [a('Un silence plus long. C’est audacieux.', 'A longer pause. That is bold.')] },
  { id: 'idle3', on: 'idle', at: 3, from: 3, say: [m('Tu écoutes la pluie ? Moi aussi. Il pleut depuis le début.', 'Are you listening to the rain? So am I. It has been raining since the start.')] },
  { id: 'idle4', on: 'idle', at: 4, from: 5, say: [p('Assieds-toi si tu veux. Pas là, il y a une aiguille.', 'Sit down if you like. Not there, there is a needle.')] },

  // A room crossed at once, without a fall.
  { id: 'fast1', on: 'fast', at: 4, say: [a('Quatre tableaux sans une chute. Je n’ai rien à écrire, c’est gênant.', 'Four scenes without a fall. I have nothing to write. It is awkward.')] },
  { id: 'fast2', on: 'fast', at: 8, from: 2, say: [p('Huit d’affilée ! Tu vas me mettre au chômage.', 'Eight in a row! You will put me out of work.')] },
  { id: 'fast3', on: 'fast', at: 12, from: 3, say: [m('Douze. Elle, elle en faisait neuf.', 'Twelve. She used to do nine.')] },

  // What is picked up.
  { id: 'ticket1', on: 'ticket', at: 1, say: [a('Un billet d’entrée. Quelqu’un devait venir, ce soir-là. Gardez-le.', 'An admission ticket. Somebody was to come that night. Keep it.')] },
  { id: 'ticket10', on: 'ticket', at: 10, say: [f('Dix billets. Dix personnes. Article 4 : on ne dépasse pas la jauge.', 'Ten tickets. Ten people. Article 4: capacity must not be exceeded.')] },
  { id: 'ticket30', on: 'ticket', at: 30, from: 3, say: [m('Rang C, place 12. Je sais qui était là. Il avait apporté des cerises.', 'Row C, seat 12. I know who sat there. He had brought cherries.')] },
  { id: 'card1', on: 'card', at: 1, say: [m('Une carte. Elle était sous la porte. On ne les ouvre pas, d’habitude.', 'A card. It was under the door. We do not usually open them.')] },
];

export interface Situation {
  chapter: number;
  /** Remarks already made in this save, as `say_<id>`. */
  said: ReadonlySet<string>;
}

/** What somebody says about it, or null. `count` is what the moment counts. */
export function remarkOn(moment: Moment, count: number, s: Situation): Remark | null {
  for (const r of REMARKS) {
    if (r.on !== moment || count < r.at || s.said.has(`say_${r.id}`)) continue;
    if (s.chapter < (r.from ?? 1) || s.chapter > (r.to ?? 12)) continue;
    // A count long past is not remarked upon: nobody says « five » at the fiftieth fall.
    if (moment === 'fall' && count > r.at + 2) continue;
    return r;
  }
  return null;
}
