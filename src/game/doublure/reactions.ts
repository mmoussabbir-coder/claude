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
  { id: 'fall1', on: 'fall', at: 1, say: [a('Ce n’est rien. On met votre lampe sur le costume suivant.', 'No harm done. Your lamp goes on the next costume.')] },
  { id: 'fall5', on: 'fall', at: 5, say: [p('Tombe, ma puce, tombe. J’ai du fil.', 'Fall all you like, sweetie. I’ve got thread.')] },
  { id: 'fall15', on: 'fall', at: 15, say: [a('J’ai connu une doublure qui ne tombait jamais. Elle était en vacances.', 'I once knew an understudy who never fell. She was on holiday.')] },
  { id: 'fall30', on: 'fall', at: 30, say: [f('Article 33 : tout ce qui tombe doit être ramassé. J’ai mal au dos.', 'Article 33: whatever falls must be picked up. My back hurts.')] },
  { id: 'fall60', on: 'fall', at: 60, from: 2, say: [m('Passe derrière le décor. Tes anciens costumes te regardent. Ils sont fiers.', 'Go behind the set. Your old costumes are watching you. They’re proud.')] },
  { id: 'fall100', on: 'fall', at: 100, say: [a('Cent chutes. Et cent fois, vous vous êtes relevée.', 'A hundred falls. And a hundred times, you got up.')] },
  { id: 'fall200', on: 'fall', at: 200, from: 3, say: [p('Deux cents costumes ! Je devrais ouvrir une boutique.', 'Two hundred costumes! I should open a shop.')] },
  { id: 'fall350', on: 'fall', at: 350, from: 5, say: [f('Trois cent cinquante. Je n’ai pas d’article pour ça.', 'Three hundred and fifty. I have no article for that.')] },

  // Falls in one room: somebody lends a hand. One per hard room.
  { id: 'room1', on: 'room', at: 7, say: [m('Prends ton temps. Personne ne te presse.', 'Take your time. Nobody is rushing you.')] },
  { id: 'room2', on: 'room', at: 8, say: [a('Regardez d’abord. Trouvez où poser le pied. Ensuite, courez.', 'Look first. Find where to put your feet. Then run.')] },
  { id: 'room3', on: 'room', at: 9, from: 2, say: [p('Respire. Moi, quand le fil casse, je me fais un thé.', 'Breathe. When my thread snaps, I make a cup of tea.')] },
  { id: 'room4', on: 'room', at: 10, from: 3, say: [a('Entre nous, même Nova ratait cette scène, aux répétitions.', 'Between us, even Nova used to miss this scene in rehearsal.')] },
  { id: 'room5', on: 'room', at: 12, from: 5, say: [f('Je n’ai pas le droit d’encourager les artistes. … Allez, courage.', 'I am not allowed to cheer for the artists. … Go on, you can do it.')] },
  { id: 'room6', on: 'room', at: 15, from: 9, say: [m('C’est moi qui ai écrit ce passage. Pardon.', 'I’m the one who wrote this part. Sorry.')] },

  // Turning the world.
  { id: 'turn60', on: 'turn', at: 60, from: 2, say: [a('Je sens un courant d’air. C’est vous qui tournez le décor ?', 'I feel a draught. Is that you turning the set?')] },
  { id: 'refused1', on: 'refused', at: 1, say: [a('Il y a un mur, de l’autre côté. Poussez-vous un peu, et réessayez.', 'There is a wall on the other side. Move over a little, and try again.')] },

  // Standing still.
  { id: 'idle1', on: 'idle', at: 1, say: [a('Un silence. Très bien. Le public adore les silences.', 'A pause. Very good. The audience loves a pause.')] },
  { id: 'idle2', on: 'idle', at: 2, from: 2, say: [a('Un silence plus long. C’est audacieux.', 'A longer pause. That is bold.')] },
  { id: 'idle3', on: 'idle', at: 3, from: 4, say: [p('Assieds-toi, si tu veux. Pas là, il y a une aiguille.', 'Sit down, if you like. Not there, there’s a needle.')] },

  // Rooms crossed at once, without a fall.
  { id: 'fast1', on: 'fast', at: 4, say: [a('Quatre salles sans une chute ! Je n’ai rien à écrire.', 'Four rooms without a fall! I have nothing to write down.')] },
  { id: 'fast2', on: 'fast', at: 8, from: 2, say: [p('Huit salles d’affilée ! Tu vas me mettre au chômage.', 'Eight rooms in a row! You’ll put me out of work.')] },

  // What is picked up.
  { id: 'ticket1', on: 'ticket', at: 1, say: [a('Un billet perdu. Gardez-le : Miette les échange contre des costumes.', 'A lost ticket. Keep it: Miette swaps them for costumes.')] },
  { id: 'card1', on: 'card', at: 1, say: [m('Une carte postale ! Il y en a souvent sous la porte verte. On ne sait pas qui les envoie.', 'A postcard! They often turn up under the green door. We don’t know who sends them.')] },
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
