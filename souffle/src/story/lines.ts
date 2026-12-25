// Every word of chapter 1. Nobody has to read them to understand: they are heard on top of what is seen.
// The picture shows a line when `when` is met, once, and only while she stands still and safe.

export type Speaker = 'irene' | 'bottle' | 'basse' | 'orphee' | 'lustre';

/** How it is said. The voice's instrument (rubbed glass, close, breathy) follows it. */
export type Tone = 'low' | 'plain' | 'shout' | 'dry' | 'winded' | 'caught';

export interface Line {
  id: string;
  who: Speaker;
  fr: string;
  en: string;
  tone: Tone;
  /** 0 beside her, 1 at the other end of the storm. */
  far: number;
  /** Seconds on screen. */
  hold: number;
  /** In play. Lines of a scene have none: the scene places them. */
  when?: {
    room: string;
    /** Where she must be, in tiles. Without it: anywhere in the room. */
    zone?: { x: number; y: number; w: number; h: number };
    /** Seconds she has stood still (grounded or clinging, hardly moving) before it is said. */
    still: number;
  };
  /** Said right after, once this one is over, after so many seconds of silence. */
  then?: { id: string; after: number };
}

export const LINES: Line[] = [
  // The opening.
  { id: 'open-1', who: 'irene', tone: 'low', far: 0, hold: 2.6, fr: 'Doucement… Voilà.', en: 'Easy… There.' },
  { id: 'open-2', who: 'irene', tone: 'caught', far: 0, hold: 1.6, fr: 'Le phare.', en: 'The lighthouse.' },
  { id: 'open-3', who: 'irene', tone: 'caught', far: 0, hold: 1.8, fr: 'Le bateau.', en: 'The boat.' },
  { id: 'open-4', who: 'irene', tone: 'low', far: 0, hold: 2.8, fr: 'Bouge pas. Je reviens.', en: 'Don’t move. I’ll be back.' },

  // In play. Seven moments.
  { id: 'c1-door', who: 'irene', tone: 'shout', far: 0.8, hold: 2.4, fr: 'Tenez bon ! J’arrive !', en: 'Hold on! I’m coming!',
    when: { room: 'c1-01', zone: { x: 31, y: 0, w: 17, h: 17 }, still: 0.2 } },
  { id: 'c1-key', who: 'irene', tone: 'dry', far: 0.7, hold: 3, fr: 'La clef. Évidemment. La clef.', en: 'The key. Of course. The key.',
    when: { room: 'c1-03', still: 0.5 } },
  { id: 'c1-window', who: 'irene', tone: 'dry', far: 0.7, hold: 2.4, fr: 'Bon. Par la fenêtre.', en: 'Right. The window, then.',
    when: { room: 'c1-05', still: 0.4 } },
  { id: 'c1-steps', who: 'irene', tone: 'plain', far: 0.6, hold: 3.6, fr: 'Un. Deux. Trois… Deux cent douze. Allez.', en: 'One. Two. Three… Two hundred and twelve. Come on.',
    when: { room: 'c1-07', still: 0.5 } },
  { id: 'c1-breath', who: 'irene', tone: 'winded', far: 0.5, hold: 3.2, fr: 'Vingt-neuf… trente… Plus de souffle.', en: 'Twenty-nine… thirty… No breath left.',
    when: { room: 'c1-10', still: 0.5 }, then: { id: 'c1-breath-2', after: 1.1 } },
  { id: 'c1-breath-2', who: 'irene', tone: 'dry', far: 0.5, hold: 2.6, fr: 'Je sais où je l’ai laissé, tiens.', en: 'And I know where I left it.' },
  { id: 'c1-tongs', who: 'irene', tone: 'low', far: 0.5, hold: 3.2, fr: 'Les Pinces vont la ranger. Elle cassera pas.', en: 'The Tongs will put her away. She won’t break.',
    when: { room: 'c1-12', still: 0.5 } },
  { id: 'c1-sorry', who: 'irene', tone: 'winded', far: 0.4, hold: 3.4, fr: 'On laisse pas une pièce en plan. Jamais.', en: 'You don’t leave a piece half made. Ever.',
    when: { room: 'c1-14', still: 0.6 }, then: { id: 'c1-sorry-2', after: 1.6 } },
  { id: 'c1-sorry-2', who: 'irene', tone: 'low', far: 0.4, hold: 1.8, fr: 'Pardon.', en: 'Sorry.' },

  // The end of the chapter. For the first time she is talking to somebody.
  { id: 'end-1', who: 'irene', tone: 'winded', far: 0.3, hold: 2, fr: 'Soixante et un…', en: 'Sixty-one…' },
  { id: 'end-2', who: 'irene', tone: 'caught', far: 0.2, hold: 2.2, fr: '…C’est toi ?', en: '…Is that you?' },
  { id: 'end-3', who: 'irene', tone: 'low', far: 0.1, hold: 3.2, fr: 'Je t’avais dit de pas bouger.', en: 'I told you not to move.' },
];

export const line = (id: string): Line => {
  const found = LINES.find((l) => l.id === id);
  if (!found) throw new Error(`No line called ${id}`);
  return found;
};
