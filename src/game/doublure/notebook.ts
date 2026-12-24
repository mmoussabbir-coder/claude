// The notebook in the pause menu: what she is after, what she has understood so far, and every conversation again.
// For whoever comes back after a week, or went too fast through a scene.

import { CHAPTERS } from './chapters';
import { GOALS } from './story';
import type { StoryDef } from '../worlds/asciiRooms';

type Pair = readonly [string, string];

/** One fact, in her own words, once the scene that teaches it has been played. In the order of the story. */
export const FACTS: ReadonlyArray<{ after: string; text: Pair }> = [
  { after: 'ld1_ouverture', text: ['Je remplace Nova, la vedette. Anselme dit qu’elle est souffrante.', 'I am standing in for Nova, the star. Anselme says she is unwell.'] },
  { after: 'ld1_ouverture', text: ['Je suis un costume de théâtre, avec une lampe allumée dedans.', 'I am a stage costume, with a lit lamp inside.'] },
  { after: 'ld1_pelagie', text: ['Quand je tombe, on met ma lampe sur le costume suivant.', 'When I fall, my lamp goes on the next costume.'] },
  { after: 'ld1_falot', text: ['Falot, le pompier, a très peur de tout ce qui est allumé.', 'Falot, the fireman, is very much afraid of anything that is lit.'] },
  { after: 'ld1_salut', text: ['La salle est vide : le public est en carton. Et chaque soir, on recommence.', 'The house is empty: the audience is cardboard. And every evening, we start again.'] },
  { after: 'ld2_magie', text: ['Il est toujours onze heures dix. Les horloges se sont arrêtées « ce soir-là ».', 'It is always ten past eleven. The clocks stopped on “that night”.'] },
  { after: 'ld2_maison', text: ['Loin de ma lumière, ils s’endorment debout. Personne n’est sorti du théâtre depuis ce soir-là.', 'Away from my light, they fall asleep on their feet. Nobody has left the theatre since that night.'] },
  { after: 'ld2_atelier', text: ['Nova n’est pas malade. Elle est tombée, pendant la dernière scène.', 'Nova is not ill. She fell, during the last scene.'] },
  { after: 'ld3_metier', text: ['La dernière scène : traverser toute la salle sur un fil, sans filet.', 'The last scene: crossing the whole house on a wire, without a net.'] },
  { after: 'ld3_chaussure', text: ['J’ai trouvé une chaussure rouge de Nova. L’autre a disparu.', 'I found one of Nova’s red shoes. The other is gone.'] },
  { after: 'ld3_corde', text: ['La lumière s’est éteinte. Quand elle est revenue, il n’y avait plus personne sur la corde. Aucun d’eux n’a regardé en bas.', 'The lights went out. When they came back, there was nobody on the rope. None of them looked down.'] },
  { after: 'duel_falot', text: ['Falot a vu de la fumée, il a cru au feu, et il m’a attaquée. Il dit que ce n’est pas la première fois.', 'Falot saw smoke, thought there was a fire, and attacked me. He says it is not the first time.'] },
  { after: 'ld4_rue', text: ['La rue était peinte. La vraie sortie est une porte verte, tout au bout de la salle.', 'The street was painted. The real way out is a green door, at the far end of the house.'] },
  { after: 'ld4_rue', text: ['Je ne peux aller à la porte verte que par la corde. Je dois savoir pourquoi Nova est tombée.', 'The rope is my only way to the green door. I must know why Nova fell.'] },
  { after: 'ld4_rue', text: ['Quelqu’un a frappé trois coups. Personne ne veut dire qui.', 'Somebody knocked three times. Nobody will say who.'] },
  { after: 'ld5_aveu', text: ['Falot a coupé la lumière, à cause de sa cigarette. Il croit que c’est sa faute.', 'Falot cut the lights, because of his cigarette. He thinks it was his fault.'] },
  { after: 'ld6_visage', text: ['Nova s’appelait en vrai Suzanne. Elle avait vingt-trois ans.', 'Nova’s real name was Suzanne. She was twenty-three.'] },
  { after: 'ld6_aveu', text: ['Pélagie a fait la robe trop longue. Elle croit que c’est sa faute.', 'Pélagie made the dress too long. She thinks it was her fault.'] },
  { after: 'ld7_aveu', text: ['Anselme a lâché la corde. Il croit que c’est sa faute.', 'Anselme let go of the rope. He thinks it was his fault.'] },
  { after: 'ld7_aveu', text: ['Il a laissé une lampe allumée. Tant qu’elle brûle, la soirée ne finit pas.', 'He left a lamp burning. As long as it burns, the evening does not end.'] },
  { after: 'ld8_carte', text: ['Un soir ici, c’est une année dehors. Trente-six ans ont passé.', 'One evening in here is one year outside. Thirty-six years have gone by.'] },
  { after: 'ld8_carte', text: ['Quelqu’un glisse des cartes postales sous la porte verte. C’est signé S.', 'Somebody slips postcards under the green door. They are signed S.'] },
  { after: 'ld8_servante', text: ['La lampe, c’est moi. Si je m’éteins, la soirée finit.', 'The lamp is me. If I go out, the evening ends.'] },
  { after: 'ld9_manuscrit', text: ['La dernière page de la pièce a été arrachée.', 'The last page of the play has been torn out.'] },
  { after: 'ld10_aveu', text: ['C’est Miette qui a écrit la pièce, et qui a rayé le filet. Elle croit que c’est sa faute.', 'Miette wrote the play, and crossed out the net. She thinks it was her fault.'] },
  { after: 'ld11_repas', text: ['Ils ont enfin regardé en bas. Il n’y a aucune trace de Nova.', 'They have finally looked down. There is no trace of Nova.'] },
  { after: 'ld11_deux', text: ['Ce soir-là, le public a applaudi. Donc il n’a vu tomber personne.', 'That night, the audience clapped. So they did not see anybody fall.'] },
  { after: 'ld11_derniere', text: ['La pièce finit par : « La lampe s’éteint. »', 'The play ends with: “The lamp goes out.”'] },
  { after: 'ld12_baton', text: ['Les trois coups viennent de la porte verte. Il y a quelqu’un dehors.', 'The three knocks come from the green door. There is somebody outside.'] },
  { after: 'ld12_porte', text: ['Suzanne n’est pas tombée. Elle a eu peur, elle a sauté dans le rideau. Ce n’était la faute de personne.', 'Suzanne did not fall. She was afraid, she jumped into the curtain. It was nobody’s fault.'] },
];

export interface Notes {
  goal: Pair | null;
  facts: Pair[];
  /** Chapters already played in, with the conversations that have been heard in them. */
  chapters: Array<{ number: number; title: Pair; scenes: StoryDef[] }>;
}

export function notesFor(played: ReadonlySet<string>, chapter: number): Notes {
  return {
    goal: GOALS[chapter - 1] ?? null,
    facts: FACTS.filter((f) => played.has(f.after)).map((f) => f.text),
    chapters: CHAPTERS.map((c, i) => ({ number: i + 1, title: c.title as Pair, scenes: c.story.filter((s) => !s.aside && played.has(s.id) && s.beats.some((b) => 'say' in b)) })).filter((c) => c.scenes.length > 0),
  };
}
