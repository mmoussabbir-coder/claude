// What people say. Short: each line gives a fact or hides one. The truth is never told by anybody, it is put together by Léon.
import type { Who } from '../cast/people.ts';
import type { World } from '../sim/world.ts';
import type { Mail } from './post.ts';
import type { Actor, Show } from './show.ts';

/** What changes when a line is said. `show` Léon takes the letter out, `fold` puts it away; `give` the one who speaks holds it, `read` opens it, `write` writes one; `post` Léon hands over what is in his bag; `take` it is snatched from him; the rest moves the scenery. */
export type Cue = 'show' | 'fold' | 'give' | 'read' | 'write' | 'post' | 'take' | 'back' | 'train' | 'depart' | 'match';
export interface Line { who: Who; fr: string; en: string; then?: Cue; /** Who receives, when it is not the first of the scene. */ to?: Who }
export interface Scene {
  id: string; room: string;
  /** Léon walks past here, or the fight is won, or another scene of the room has just ended (then so many seconds pass). */ from: number | 'start' | 'won' | { after: string; pause: number };
  /** Not before this one has been heard. */ since?: string;
  lines: Line[]; /** Runs off when all is said. */ exit?: Who; /** Whoever is met here receives the letters of this chapter, or everything that is left; `last` is said after that. */ gives?: number | 'rest'; last?: Line[]; cast(w: World): Actor[];
}
const L = (who: Who, fr: string, en: string, then?: Cue, to?: Who): Line => ({ who, fr, en, then, to });

/* where one can stand */
const hard = (w: World, x: number, y: number) => '#s%c='.includes(w.cell(Math.floor(x), y)), bad = (w: World, x: number, y: number) => '^w'.includes(w.cell(Math.floor(x), y));
/** The ground under this place, looked for from the height of Léon. Null over water, brambles or nothing. */
export function floorAt(w: World, x: number, from = w.me.y): number | null { if (x < 0.5 || x > w.room.cols - 0.5) return null; let y = Math.floor(from - 0.01); while (y > 1 && hard(w, x, y)) y--; for (y++; y < w.room.rows; y++) { if (bad(w, x, y)) return null; if (hard(w, x, y)) return y; } return null; }
/** As near as possible to `x`, on something firm, and not on top of Léon. */
export function near(w: World, x: number, apart = 1.8, most = 9): { x: number; y: number } {
  for (let d = 0; d < most; d += 0.25) for (const s of [1, -1]) { const X = x + d * s, y = floorAt(w, X); if (y === null || Math.abs(X - w.me.x) < apart || Math.abs(y - w.me.y) > 3.1 || w.room.things.some((t) => t.kind === 'box' && Math.abs(t.x - X) < 2 && Math.abs(t.y - y) < 3) || [-0.5, 0.5].some((e) => floorAt(w, X + e) !== y)) continue; return { x: X, y }; }
  return { x: Math.max(1, Math.min(w.room.cols - 1, x)), y: w.me.y };
}
/** Someone who waits a little further than the door by which he came in. */
const ahead = (who: Who, d: number, does?: Actor['does']) => (w: World): Actor[] => { const at = near({ ...w, me: { ...w.me, x: w.room.start.x, y: w.room.start.y } }, w.room.start.x + d, 2.4); return [{ who, ...at, face: -1, does }]; };
/** Whoever has just been beaten, where the fight has left them. */
const beaten = (who: Who, does?: Actor['does']) => (w: World): Actor[] => { const x = w.boss?.x ?? w.me.x + 2.5, y = floorAt(w, x) ?? w.me.y; return [{ who, x, y, face: x > w.me.x ? -1 : 1, does }]; };
/** Someone who has seen it all from further off, and comes; from the side where there is more room. */
const comes = (who: Who) => (w: World): Actor[] => { const s = w.me.x < w.room.cols / 2 ? 1 : -1, x = Math.max(1, Math.min(w.room.cols - 1, w.me.x + s * 12)); return [{ who, x, y: floorAt(w, x) ?? w.me.y, face: -s as 1 | -1 }]; };

export const SCENES: Scene[] = [
  { id: '1-1', room: '1-1', from: 7.0, cast: () => [{ who: 'anatole', x: 9.3, y: 11, face: -1 }], lines: [
    L('anatole', 'Voilà. J’ai fermé la porte. La poste, c’est fini.', 'There. I’ve locked the door. The post office is done.'),
    L('leon', 'Il reste une lettre dans le casier.', 'There is one letter left in the box.', 'show'),
    L('anatole', 'Une poste restante. Vingt ans qu’elle attend qu’on vienne la chercher.', 'Held for collection. Twenty years it has waited for someone to come.'),
    L('leon', '« Pour Margot, à la gare. » Quelqu’un l’a prévenue ?', '“For Margot, at the station.” Did anyone tell her?'),
    L('anatole', '… Non. Demain à six heures dix, le premier train emporte ce qui reste. Laisse-la partir avec.', '… No. Tomorrow at ten past six the first train takes whatever is left. Let it go.'),
    L('anatole', 'Quand il sera passé, je m’en irai aussi. Demain soir. Je n’ai plus rien à garder.', 'When it has gone, I will go too. Tomorrow evening. I have nothing left to keep.'),
    L('leon', 'Jusqu’à six heures dix, je suis encore facteur.', 'Until ten past six, I am still a postman.', 'fold') ] },
  { id: '1-10', room: '1-10', from: 'won', cast: beaten('rousse'), lines: [
    L('rousse', 'Garde-le, ton sac. Il n’y a qu’une lettre dedans, et elle n’est pas pour moi.', 'Keep your bag. There is only one letter in it, and it’s not for me.'),
    L('leon', 'C’est vous, tout ce courrier dans la neige ?', 'Was that you, all that post in the snow?'),
    L('rousse', 'Vingt sacs, que j’ai ouverts. Jamais une lettre pour moi.', 'Twenty bags I’ve opened. Never one letter for me.'),
    L('leon', 'À quel nom ?', 'What name?'),
    L('rousse', 'Rousse.', 'Rousse.'),
    L('leon', '… Je n’ai rien au nom de Rousse.', '… I have nothing for Rousse.'),
    L('rousse', 'C’est ce qu’ils disent tous.', 'They always say that.') ] },
  { id: '2-1', room: '2-1', from: 3.7, cast: () => [{ who: 'firmin', x: 5.45, y: 12, face: -1 }], lines: [
    L('firmin', 'C’est vous, tout ce bruit ? Je dors, moi, l’hiver.', 'Was that you, all that noise? Some of us sleep in winter.'),
    L('leon', 'C’était la montagne. Je porte une lettre à la gare.', 'That was the mountain. I am taking a letter to the station.'),
    L('firmin', 'En pleine nuit, par la route gelée ? Le dernier à avoir fait ça, c’était il y a vingt ans.', 'At night, on the frozen road? The last one who did that, it was twenty years ago.'),
    L('leon', 'Un facteur ?', 'A postman?'),
    L('firmin', 'Un facteur. Il est parti avec une lettre. Il est revenu avec la même.', 'A postman. He left with a letter. He came back with the same one.'),
    L('firmin', 'Il a dit qu’il neigeait trop. Il ne neigeait pas.', 'He said it was snowing too hard. It was not snowing.') ] },
  { id: '2-7', room: '2-7', from: 'won', cast: (w) => { const r = w.me.x > w.boss!.x ? 1 : -1; return [{ who: 'gaspard', x: Math.max(4, Math.min(22, w.boss!.x + 1.2 * r)), y: 11, face: r }]; }, lines: [
    L('gaspard', 'Hein ? Quoi ? J’ai dormi ?', 'Huh? What? Was I asleep?'),
    L('leon', 'Vous, oui. Votre machine, non.', 'You were. Your machine was not.'),
    L('gaspard', 'Pardon, facteur. Je dégage la voie pour le six heures dix. C’est le dernier : la gare ferme aussi.', 'Sorry, postman. I am clearing the line for the ten past six. It is the last one: the station is closing too.'),
    L('leon', 'Et Margot ?', 'And Margot?'),
    L('gaspard', 'Elle part avec. Sa valise est déjà sur le quai.', 'She leaves with it. Her suitcase is already on the platform.'),
    L('gaspard', 'C’est drôle. Dans le temps, un facteur montait avec moi, tous les dimanches. Pour la gare, qu’il disait. Il descendait toujours au col.', 'Funny. In the old days a postman rode with me, every Sunday. To the station, he said. He always got off at the pass.'),
    L('leon', 'Il n’y a pas de courrier, le dimanche.', 'There is no post on Sundays.'),
    L('gaspard', 'C’est ce que je lui disais.', 'That is what I used to tell him.') ] },
  { id: '3-7', room: '3-7', from: 'won', gives: 3, cast: () => [], lines: [
    L('hortense', 'Assez. Tu creuses trop bien pour un repas.', 'Enough. You dig too well for a meal.'),
    L('leon', 'Je ne suis pas un repas. Je suis le facteur.', 'I am not a meal. I am the postman.'),
    L('hortense', 'Personne ne m’écrit. Moi, je regarde. Toutes les nuits.', 'Nobody writes to me. I watch. Every night.'),
    L('leon', 'Alors vous savez qui a écrit cette lettre.', 'Then you know who wrote this letter.', 'show'),
    L('hortense', 'Je sais deux lampes. Une à la gare, une à la poste. Chaque soir, chacune attend que l’autre s’éteigne.', 'I know two lamps. One at the station, one at the post office. Every evening, each waits for the other to go out.'),
    L('hortense', 'Depuis vingt ans.', 'For twenty years.'),
    L('leon', 'À la poste… Le soir, à la poste, il n’y a qu’Anatole.', 'At the post office… In the evening there is only Anatole.', 'fold') ] },
  { id: '4-5', room: '4-5', from: 'start', cast: ahead('gaspard', 3), lines: [
    L('gaspard', 'Facteur ! Vous l’entendez ?', 'Postman! Do you hear it?'),
    L('leon', 'Le six heures dix.', 'The ten past six.'),
    L('gaspard', 'Ses freins ont gelé. À cette allure, il ne s’arrêtera pas à la gare.', 'Its brakes have frozen. At that speed it will not stop at the station.'),
    L('leon', 'Et après la gare ?', 'And after the station?'),
    L('gaspard', 'Après la gare, il n’y a plus de rails.', 'After the station there are no more rails.'),
    L('leon', 'Le mécanicien le sait ?', 'Does the driver know?'),
    L('gaspard', 'Il tire dessus depuis le col. Mais il n’a que deux bras. Moi, je coupe par la route.', 'He has been pulling on them since the pass. But he only has two arms. I’ll cut across by the road.') ] },
  { id: '4-6', room: '4-6', from: 14.4, cast: platform, lines: [
    L('margot', 'La gare est fermée, jeune homme. Et le train arrive.', 'The station is closed, young man. And the train is coming.'),
    L('leon', 'Une lettre pour vous, madame. Elle a vingt ans de retard.', 'A letter for you, madam. It is twenty years late.', 'show'),
    L('margot', 'Cette écriture… Elle était sur tous mes colis.', 'This writing… It was on every parcel I ever got.', 'give'),
    L('margot', '« Margot, je vous ai apporté des milliers de lettres. Aucune n’était de moi. Celle-ci, si. »', '“Margot, I have brought you thousands of letters. Not one was from me. This one is.”', 'read'),
    L('margot', '« Je laisse ma lampe allumée. Venez quand vous voudrez. Anatole. »', '“I leave my lamp lit. Come whenever you like. Anatole.”'),
    L('leon', 'Votre train, madame.', 'Your train, madam.', 'train'),
    L('margot', 'Dites-moi, facteur. Sa lampe… elle est encore allumée ?', 'Tell me, postman. His lamp… is it still lit?', 'give'),
    L('leon', 'Tous les soirs.', 'Every evening.'),
    L('margot', 'Six heures dix. Il part à l’heure. Pas moi.', 'Ten past six. It leaves on time. I don’t.', 'depart') ] },
  { id: '4-6-answer', room: '4-6', from: { after: '4-6', pause: 4.2 }, cast: platform, lines: [
    L('leon', 'Anatole s’en va ce soir. Il a dû entendre siffler. Il vous croit dedans.', 'Anatole is leaving tonight. He must have heard the whistle. He thinks you are on it.'),
    L('margot', 'Alors il faut lui répondre.', 'Then he must have an answer.', 'write'),
    L('leon', '… C’est tout ?', '… Is that all?'),
    L('margot', 'J’ai tenu une gare. J’écris court.', 'I have run a station. I keep it short.', 'give'),
    L('margot', 'Gaspard me ramène par la voie. Elle est sous la neige jusqu’au bout : on y sera tard.', 'Gaspard will take me home along the line. It is snowed under all the way: we will be there late.'),
    L('leon', 'J’y serai avant.', 'I will be there first.', 'back') ] },
  { id: '4-6-sack', room: '4-6', from: 26.5, since: '4-6-answer', gives: 4, cast: platform, lines: [
    L('gaspard', 'Attendez. Le train a laissé un sac. Le dernier.', 'Wait. The train left a sack. The last one.'),
    L('leon', 'Une seule lettre. « Églantine, à la scierie. »', 'Just one letter. “Églantine, at the sawmill.”', 'show'),
    L('gaspard', 'Encore elle. Il en vient une tous les hivers. La scierie est fermée, alors Anatole les garde.', 'Her again. One comes every winter. The sawmill is closed, so Anatole keeps them.'),
    L('leon', 'Quelqu’un l’a prévenue ?', 'Did anyone tell her?'),
    L('gaspard', 'Prévenir qui ? Il n’y a plus personne, à la scierie.', 'Tell who? There is nobody at the sawmill any more.'),
    L('leon', 'Je la prends. … Il est six heures et quart. Je ne suis plus facteur.', 'I’ll take it. … It is a quarter past six. I am not a postman any more.', 'fold'),
    L('gaspard', 'Ça ne se voit pas.', 'It doesn’t show.') ] },
  { id: '5-1', room: '5-1', from: 'start', gives: 1, cast: ahead('berthe', 3.6), lines: [
    L('berthe', 'Ne dis rien. J’ai mal atterri.', 'Don’t say a word. I landed badly.'),
    L('leon', 'Berthe ? Qu’est-ce que vous faites de ce côté de la montagne ?', 'Berthe? What are you doing on this side of the mountain?'),
    L('berthe', 'Le pain de la gare. Tous les matins, par-dessus le col. Ce matin, le pont de neige est tombé. J’étais posée dessus.', 'Bread for the station. Every morning, over the pass. This morning the snow bridge fell. I was sitting on it.'),
    L('leon', 'Alors la route est coupée.', 'Then the road is cut.'),
    L('berthe', 'C’est le dégel, mon petit, tout descend. Il te reste le bas : le bois, le lac, et la montagne par-derrière.', 'It’s the thaw, my boy, everything is coming down. That leaves the low way: the wood, the lake, then up the back of the mountain.'),
    L('leon', 'C’est trois fois plus long.', 'That is three times as far.') ], last: [
    L('berthe', 'Moi, avec cette aile, je rentre assise, à côté de Gaspard. Et toi, qu’est-ce que tu fais encore là ?', 'With this wing I’m going home sitting down, next to Gaspard. And you, why are you still here?') ] },
  { id: '5-2', room: '5-2', from: 'start', gives: 2, cast: ahead('firmin', 3.2), lines: [
    L('firmin', 'Encore vous. Et encore du bruit.', 'You again. And noise again.'),
    L('leon', 'C’est l’eau. Il dégèle.', 'It’s the water. It is thawing.'),
    L('firmin', 'Je sais qu’il dégèle. J’ai les pieds dedans depuis ce matin.', 'I know it is thawing. My feet have been in it since this morning.'),
    L('leon', 'Vous n’habitez pas de l’autre côté du col ?', 'Don’t you live on the other side of the pass?'),
    L('firmin', 'Un terrier, monsieur, ça a deux portes. Une devant, pour les gens. Une derrière, pour les éviter.', 'A burrow, sir, has two doors. One in front, for people. One behind, to avoid them.') ] },
  { id: '5-9', room: '5-9', from: 'won', gives: 5, cast: beaten('barnabe', 'sit'), lines: [
    L('barnabe', '… C’était toi, le bruit ?', '… Was that you, the noise?'),
    L('leon', 'C’était l’eau. Il pleut dans votre chambre.', 'It was the water. It is raining in your bedroom.'),
    L('barnabe', 'Ah. … Je t’ai beaucoup tapé dessus ?', 'Ah. … Did I hit you a lot?'),
    L('leon', 'Un peu partout. Vous connaissez une Églantine, à la scierie ?', 'Here and there. Do you know an Églantine, at the sawmill?', 'show'),
    L('barnabe', 'La petite de la scierie. … Toute rousse. Elle mordait.', 'The little one at the sawmill. … Red all over. She used to bite.'),
    L('leon', 'Rousse ?', 'Red?', 'fold'),
    L('barnabe', 'Comme un feu. Sa mère est partie au bout de la ligne, pour le travail. Elle devait écrire.', 'Like a fire. Her mother went to the far end of the line, for work. She was going to write.') ] },
  { id: '6-1', room: '6-1', from: 'start', exit: 'ondine', cast: ahead('ondine', 3.4), lines: [
    L('ondine', 'Stop ! Bouge plus ! … Si, bouge, c’est pire.', 'Stop! Don’t move! … No, do move, that’s worse.'),
    L('leon', 'Je cherche le bac.', 'I’m looking for the ferry.'),
    L('ondine', 'C’est moi, le bac. Le bateau, lui, il est au fond. Le Vieux l’a croqué mardi.', 'I am the ferry. The boat, now, that’s at the bottom. The Old One ate it on Tuesday.'),
    L('leon', 'Le Vieux ?', 'The Old One?'),
    L('ondine', 'Un brochet. Long comme d’ici à là. … Non, plus long. Il casse tout. La barque, les rames, mes nerfs.', 'A pike. Long as from here to there. … No, longer. He breaks everything. The boat, the oars, my nerves.'),
    L('leon', 'Il faut que je passe avant ce soir.', 'I have to be across before tonight.'),
    L('ondine', 'Alors à pied tant que ça porte, et à la nage quand ça ne porte plus. Je fais le tour. Je t’attends en face. Enfin, j’attends.', 'Then walk as long as it holds, and swim when it doesn’t. I’ll go round. I’ll wait for you over there. Well, I’ll wait.') ] },
  { id: '6-9', room: '6-9', from: 'won', gives: 6, cast: comes('ondine'), lines: [
    L('ondine', 'Lui lâche pas la tête ! … Qu’est-ce qu’il a, dans la bouche ?', 'Don’t let go of his head! … What’s that in his mouth?'),
    L('leon', 'Des hameçons. … Voilà. C’était le dernier.', 'Hooks. … There. That was the last one.'),
    L('ondine', 'Il en avait beaucoup ?', 'Did he have many?'),
    L('leon', 'Onze.', 'Eleven.'),
    L('ondine', 'Onze. Et moi qui lui tapais sur le nez avec ma gaffe.', 'Eleven. And there was I, hitting him on the nose with my boathook.'),
    L('ondine', 'Il me regarde. Qu’est-ce qu’il veut ?', 'He’s looking at me. What does he want?'),
    L('leon', 'C’est la gaffe, qu’il regarde.', 'It’s the boathook he is looking at.'),
    L('ondine', '… Je la baisse. Voilà. Elle est baissée.', '… I’m putting it down. There. It’s down.') ] },
  { id: '7-4', room: '7-4', from: 'start', cast: ahead('aristide', 3.4), lines: [
    L('aristide', 'Tiens. Un facteur. On n’est pourtant pas dimanche.', 'Well. A postman. And yet it is not Sunday.'),
    L('leon', 'Il n’y a pas de courrier, le dimanche.', 'There is no post on Sundays.'),
    L('aristide', 'Il montait quand même. Il s’arrêtait au col, il regardait la lampe de la gare, il redescendait.', 'He came up all the same. He would stop at the pass, look at the lamp of the station, and go back down.'),
    L('leon', 'Longtemps ?', 'For long?'),
    L('aristide', 'Vingt ans. J’ai usé deux paires de lunettes à le regarder ne pas y aller.', 'Twenty years. I wore out two pairs of spectacles watching him not go.'),
    L('leon', 'Il vous parlait ?', 'Did he talk to you?'),
    L('aristide', 'Il me disait qu’il neigeait. Par politesse, j’ouvrais mon parapluie.', 'He told me it was snowing. Out of politeness, I would open my umbrella.'),
    L('aristide', 'Au-dessus, la pente ne tient plus que par habitude. Évitez de tousser.', 'Above here, the slope only holds out of habit. Try not to cough.') ] },
  { id: '7-9', room: '7-9', from: 'won', gives: 7, cast: comes('aristide'), lines: [
    L('aristide', 'J’ai vu des gens descendre avec l’avalanche. Monter, c’est la première fois.', 'I have seen people go down with the avalanche. Up, that is a first.') ], last: [
    L('leon', 'C’est encore loin, le village ?', 'Is the village still far?'),
    L('aristide', 'Tout en bas. Vous voyez la lampe ? C’est la poste. Il fait sa valise.', 'All the way down. Do you see the lamp? That is the post office. He is packing.'),
    L('leon', 'Vous voyez ça d’ici ?', 'You can see that from here?'),
    L('aristide', 'Il plie ses chemises. Il lui en reste deux.', 'He is folding his shirts. He has two left.'),
    L('leon', 'Alors je ne m’assieds pas.', 'Then I won’t sit down.') ] },
  { id: '8-1', room: '8-1', from: 'start', exit: 'rousse', cast: ahead('rousse', 4.2), lines: [
    L('rousse', 'Encore toi. Cette fois, tu rapportes quelque chose.', 'You again. This time you’re bringing something back.'),
    L('leon', 'Une réponse. Elle n’est pas pour vous.', 'An answer. It is not for you.', 'show'),
    L('rousse', 'Elles ne sont jamais pour moi.', 'They never are.', 'take'),
    L('leon', 'Rendez-la ! Il s’en va ce soir !', 'Give it back! He is leaving tonight!'),
    L('rousse', 'Viens la chercher. À la scierie.', 'Come and get it. At the sawmill.'),
    L('leon', '… À la scierie.', '… At the sawmill.') ] },
  { id: '8-3', room: '8-3', from: 'start', gives: 'rest', cast: ahead('hortense', 4.6), lines: [
    L('hortense', 'Te revoilà. Tu marches toujours comme un repas.', 'You again. You still walk like a meal.'),
    L('leon', 'Les deux lampes. Vous les voyez ?', 'The two lamps. Can you see them?'),
    L('hortense', 'Celle de la gare s’est éteinte ce matin.', 'The one at the station went out this morning.'),
    L('leon', 'Et l’autre ?', 'And the other?'),
    L('hortense', 'Il a mis son manteau. Il la regarde.', 'He has put his coat on. He is looking at it.') ], last: [
    L('hortense', 'Va.', 'Go.') ] },
  { id: '8-8', room: '8-8', from: 'won', cast: beaten('rousse'), lines: [
    L('rousse', 'Tiens. Celle-là, je ne l’ai pas ouverte. Elle est pour quelqu’un.', 'Here. This one I didn’t open. It’s for somebody.', 'back'),
    L('leon', 'Comment on vous appelait, quand vous étiez petite ?', 'What did they call you, when you were small?'),
    L('rousse', '… Églantine. Pourquoi ?', '… Églantine. Why?'),
    L('leon', '« Églantine, à la scierie. » Il en vient une tous les hivers.', '“Églantine, at the sawmill.” One comes every winter.', 'post'),
    L('rousse', '« Cette année encore, j’ai refait ton lit. Viens. Maman. »', '“This year again, I have made up your bed. Come. Mum.”', 'read'),
    L('rousse', '… Il n’y a plus de train.', '… There are no more trains.', 'give'),
    L('leon', 'Il y a huit autres lettres à la poste. Venez vite, ça ferme.', 'There are eight more letters at the post office. Come quickly, it is closing.') ] },
];
function platform(w: World): Actor[] { void w; return [{ who: 'margot', x: 17.4, y: 11, face: -1 }, { who: 'gaspard', x: 30.6, y: 11, face: -1 }, { who: 'sack', x: 29.2, y: 11, face: 1 }]; }

/** When Léon hands over what he has found in the snow. */
export const HAND: Record<number, Record<Mail, Line[]>> = {
  1: { none: [], again: [], some: [
    L('leon', 'J’ai du courrier pour vous. Il était dans la neige.', 'I have some post for you. It was in the snow.', 'post'),
    L('berthe', 'Avec tes pattes mouillées ! … Donne.', 'With those wet paws! … Give it here.') ], all: [
    L('leon', 'J’ai du courrier pour vous. Tout un hiver, dans la neige.', 'I have some post for you. A whole winter of it, in the snow.', 'post'),
    L('berthe', 'C’est le petit ! Mon mitron ! Il n’a jamais su tenir un crayon. Un pétrin, oui.', 'It’s the boy! My apprentice! He never could hold a pencil. A dough trough, yes.') ] },
  2: { none: [
    L('firmin', 'Et rien pour moi, bien sûr. Tant mieux. Bonne nuit.', 'And nothing for me, of course. All the better. Good night.') ], again: [], some: [
    L('leon', 'J’ai du courrier pour vous.', 'I have some post for you.', 'post'),
    L('firmin', 'C’est ma sœur. Posez ça au sec. … Si vous trouvez du sec.', 'It’s my sister. Put it somewhere dry. … If you find anywhere dry.') ], all: [
    L('leon', 'J’ai du courrier pour vous. Beaucoup.', 'I have some post for you. A lot.', 'post'),
    L('firmin', 'Toutes de ma sœur. Elle a peur que je dorme mal.', 'All from my sister. She worries that I sleep badly.'),
    L('leon', 'Et vous dormez mal ?', 'And do you?'),
    L('firmin', 'Depuis que vous livrez, oui.', 'Since you started delivering, yes.') ] },
  3: { none: [], again: [], some: [
    L('leon', 'Vous disiez que personne ne vous écrit. Il y avait ça, dans la neige.', 'You said that nobody writes to you. This was in the snow.', 'post'),
    L('hortense', '… C’est mon nom.', '… That is my name.'),
    L('hortense', 'Pose-les. Et ne me regarde pas.', 'Put them down. And don’t watch me.') ], all: [
    L('leon', 'Vous disiez que personne ne vous écrit. Il y avait tout ça, dans la neige.', 'You said that nobody writes to you. All this was in the snow.', 'post'),
    L('hortense', '… Toutes ?', '… All of them?'),
    L('leon', 'Toutes.', 'All of them.'),
    L('hortense', 'Pose-les. Et ne me regarde pas.', 'Put them down. And don’t watch me.') ] },
  4: { none: [], again: [], some: [
    L('leon', 'Et ça, c’est pour vous. De la Compagnie.', 'And this is for you. From the Company.', 'post'),
    L('gaspard', 'La Compagnie ? Ce n’est jamais bon signe. Je lirai en roulant.', 'The Company? That is never a good sign. I’ll read it on the way.'),
    L('leon', 'Lisez plutôt à l’arrêt.', 'Better read it standing still.') ], all: [
    L('leon', 'Et ça, c’est pour vous. De la Compagnie. Il y en a pour quatre ans.', 'And this is for you. From the Company. Four years’ worth.', 'post'),
    L('gaspard', 'Voyons. … Oh.', 'Let’s see. … Oh.', 'read'),
    L('leon', 'Une mauvaise nouvelle ?', 'Bad news?'),
    L('gaspard', 'Une vieille nouvelle. Portez vos lettres, facteur. Moi, je déneige.', 'Old news. You see to your letters, postman. I’ll see to the snow.', 'give') ] },
  5: { none: [
    L('barnabe', 'Rien pour moi ? C’est normal. Ils savent que je dors.', 'Nothing for me? That’s all right. They know I’m asleep.') ], again: [], some: [
    L('leon', 'J’ai aussi du courrier pour vous.', 'I have some post for you, too.', 'post'),
    L('barnabe', 'Mets-le sous mon oreiller. … J’ai pas d’oreiller. Mets-le sous moi.', 'Put it under my pillow. … I have no pillow. Put it under me.') ], all: [
    L('leon', 'Et tout ça, c’est pour vous.', 'And all this is for you.', 'post'),
    L('barnabe', 'J’ai dormi combien de temps ?', 'How long did I sleep?'),
    L('leon', 'Neuf hivers, d’après les cachets.', 'Nine winters, by the postmarks.'),
    L('barnabe', '… Je me disais, aussi, que j’avais faim.', '… I did wonder why I was hungry.') ] },
  6: { none: [], again: [], some: [
    L('leon', 'J’ai aussi du courrier. Un peu mouillé.', 'I have some post, too. A little wet.', 'post'),
    L('ondine', 'Un peu ? On pourrait l’essorer ! Donne, donne, je le mets à sécher.', 'A little? You could wring it! Give, give, I’ll hang it up.') ], all: [
    L('leon', 'J’ai aussi du courrier. Un peu mouillé.', 'I have some post, too. A little wet.', 'post'),
    L('ondine', 'Mais ça tinte ! Qu’est-ce qu’il y a dedans ?', 'But they clink! What’s in them?'),
    L('leon', 'Je ne les ouvre pas. Je les porte.', 'I don’t open them. I carry them.') ] },
  7: { none: [], again: [], some: [
    L('leon', 'J’ai du courrier pour vous.', 'I have some post for you.', 'post'),
    L('aristide', 'Poche de gauche, je vous prie. La droite a un trou.', 'Left pocket, if you please. The right one has a hole.') ], all: [
    L('leon', 'J’ai du courrier pour vous. Toujours la même adresse au dos.', 'I have some post for you. Always the same address on the back.', 'post'),
    L('aristide', 'Deux que j’ai gardés quatre jours au refuge, une fois, par gros temps. … Tiens. Ils sont cinq.', 'Two I once kept at the refuge for four days, in foul weather. … Well. They are five now.', 'read'),
    L('leon', 'Des ennuis ?', 'Trouble?', undefined),
    L('aristide', 'Des enfants.', 'Children.', 'give') ] },
};
/** She takes along whatever has not found its door yet. */
export const NIGHT: Line[] = [
  L('hortense', 'Ton sac est encore plein. Donne. La nuit, je passe partout, et personne ne m’entend.', 'Your bag is still full. Give it to me. At night I go everywhere, and nobody hears me.', 'give'),
  L('leon', 'C’est un travail de facteur.', 'That is a postman’s work.'),
  L('hortense', 'C’est ce que je dis.', 'That is what I am saying.') ];
/** And one line of what was in them, for who has brought them all. */
export const INSIDE: Record<number, { fr: string; en: string }> = {
  1: { fr: 'Son ancien mitron a sa boulangerie, au loin. Il a tout essayé pour refaire le pain de Berthe. « C’est l’eau qui n’est pas la bonne. Gardez-moi une place au four. »', en: 'Her old apprentice has a bakery of his own, far away. He has tried everything to make Berthe’s bread. “It’s the water that isn’t right. Keep me a place at the oven.”' },
  2: { fr: 'Sa sœur, de l’autre versant. « Tu dors ? » Puis : « Et là, tu dors ? » Puis : « Si tu dors, ne réponds pas. »', en: 'His sister, from the other slope. “Are you asleep?” Then: “And now, are you asleep?” Then: “If you are asleep, don’t answer.”' },
  3: { fr: 'Un veilleur, au bout du lac. Il voit chaque nuit deux lampes jaunes dans la forêt. « Je n’ose pas me coucher avant vous. »', en: 'A night watchman, at the far end of the lake. Every night he sees two yellow lamps in the forest. “I don’t like to go to bed before you.”' },
  4: { fr: 'La Compagnie lui souhaite une bonne retraite. Le cachet a quatre ans. Le lendemain, il avait encore déneigé la ligne.', en: 'The Company wishes him a happy retirement. The postmark is four years old. The day after, he had cleared the line again.' },
  5: { fr: 'La mère de la petite, à la scierie. « Vous qui êtes son voisin, dites-lui que j’écris. » Il dormait.', en: 'The mother of the little one at the sawmill. “You are her neighbour: tell her that I write.” He was asleep.' },
  6: { fr: 'Un passager parti sans payer, un matin d’été. Il envoie la pièce. Dans la dernière, il y en a deux : « L’autre, c’est pour le retour. »', en: 'A passenger who left without paying, one summer morning. He sends the coin. In the last letter there are two: “The other one is for the way back.”' },
  7: { fr: 'Deux voyageurs qu’il a gardés au chaud, par gros temps. Ils ont appelé leur aîné Aristide. Le deuxième aussi. La petite aussi.', en: 'Two travellers he kept warm in foul weather. They called their first child Aristide. The second one too. The little girl too.' },
  8: { fr: 'Mille dimanches d’Anatole. Elles commencent toutes pareil : « Margot, aujourd’hui, il ne neigeait pas. »', en: 'A thousand of Anatole’s Sundays. They all begin the same way: “Margot, today it was not snowing.”' },
};
export const NAMES: Partial<Record<Who, string>> = { berthe: 'Berthe', firmin: 'Firmin', hortense: 'Hortense', gaspard: 'Gaspard', barnabe: 'Barnabé', ondine: 'Ondine', aristide: 'Aristide', margot: 'Margot' };

export const sceneOf = (id: string): Scene | undefined => SCENES.find((s) => s.id === id);
export const scenesIn = (room: string): Scene[] => SCENES.filter((s) => s.room === room);
/** The fight itself goes on drawing these two once it is over: the scene has nobody to add. */
const STAYS: Partial<Record<Who, true>> = { hortense: true };
export const casts = (s: Scene, w: World): Actor[] => (s.from === 'won' && w.boss && STAYS[s.lines[0].who] ? [] : s.cast(w));
/** Everyone who lives in this room takes his place. She who ran off with the answer is not there twice. */
export function settle(show: Show, w: World, heard: readonly string[]): void {
  show.cast.list = []; show.cast.bags = w.room.id === '4-6' ? [[18.5, 11]] : []; if (w.room.id === '8-9') { porch(show, w); return; }
  const s = scenesIn(w.room.id)[0]; if (s && (s.from !== 'won' || w.boss?.won) && !(s.exit && heard.includes(`scene-${s.id}`))) show.cast.list = casts(s, w);
}

/* The last room. */
/** The post office, its door and its lamp: `s` is the side from which Léon comes in. */
export function porchOf(w: World): { x: number; y: number; s: 1 | -1 } { const h = w.room.decor.find((d) => d.kind === 'H'), s = w.room.start.x > (h?.x ?? w.room.cols * 0.35) ? 1 : -1, x = h ? h.x + 2.3 * s : w.room.cols * 0.35, y = floorAt({ ...w, me: { ...w.me, y: h ? h.y + 1 : w.room.start.y } } as World, x) ?? w.room.start.y; return { x, y, s }; }
/** Dark, the door locked, his bag in his hand. The lamp hangs between him and the door. */
function porch(show: Show, w: World): void { const p = porchOf(w); show.cast.lamps = 0; show.cast.list = [{ who: 'lamp', x: p.x - 0.75 * p.s, y: p.y, face: p.s, does: 'idle' }, { who: 'anatole', x: p.x, y: p.y, face: -p.s as 1 | -1, does: 'leave' }]; }
/** What each one brings to say. `some`: a letter has reached him. `all`: every one has, and he comes with an answer. */
type Says = { some: Line[]; all: Line[] };
export const HOME: { door: Line[]; rousse: Line[]; guests: [Who, number, Says][]; berthe: Says; gaspard: Says; line: Line[]; margot: Says; end: Line[] } = {
  door: [
    L('anatole', 'La poste est fermée.', 'The post office is closed.'),
    L('leon', 'Il reste une lettre.', 'There is one letter left.', 'show'),
    L('anatole', 'Dans le casier ? J’ai vérifié. Deux fois.', 'In the box? I checked. Twice.'),
    L('leon', 'Dans mon sac. Elle est pour vous.', 'In my bag. It’s for you.'),
    L('anatole', 'Personne ne m’écrit. C’est moi, la poste.', 'Nobody writes to me. I am the post.', 'give'),
    L('anatole', '« Anatole. Vous avez mis vingt ans. Je mets un jour. Laissez allumé. Margot. »', '“Anatole. You took twenty years. I will take one day. Leave it lit. Margot.”', 'read'),
    L('anatole', '… Où est-ce que j’ai mis les allumettes ?', '… Where did I put the matches?', 'match'),
    L('leon', 'Vous les avez dans la main.', 'They are in your hand.') ],
  rousse: [
    L('rousse', 'Il paraît qu’il y a du courrier pour moi.', 'They say there’s some post for me.'),
    L('anatole', 'À quel nom ?', 'What name?'),
    L('rousse', '… Églantine.', '… Églantine.'),
    L('anatole', 'Huit lettres. Je les gardais au sec. Signez ici.', 'Eight letters. I was keeping them dry. Sign here.'),
    L('rousse', 'Je ne sais que mordre dedans.', 'I only know how to bite them.', 'give'),
    L('anatole', 'Ça ira.', 'That will do.') ],
  guests: [
    ['firmin', 2, { some: [
      L('firmin', 'C’est ouvert ? J’ai vu de la lumière. J’essayais de dormir.', 'Are you open? I saw a light. I was trying to sleep.') ], all: [
      L('firmin', 'C’est ouvert ? J’ai une réponse à poster. Pour ma sœur. J’ai mis : « Oui. »', 'Are you open? I have an answer to post. To my sister. I put: “Yes.”', 'give'),
      L('anatole', '« Oui » quoi ?', '“Yes” what?'),
      L('firmin', 'Elle comprendra.', 'She will understand.') ] }],
    ['ondine', 6, { some: [
      L('ondine', 'Je suis venue par le ruisseau ! C’est plus court, mais on arrive mouillé.', 'I came up the stream! It’s shorter, but you arrive wet.') ], all: [
      L('ondine', 'Un timbre pour loin, s’il vous plaît ! Je lui renvoie une pièce. Le retour, chez moi, c’est gratuit.', 'A stamp for somewhere far, please! I’m sending him one coin back. With me, the way back is free.', 'give') ] }],
    ['aristide', 7, { some: [
      L('aristide', 'Bonsoir, Anatole. Il ne neige pas, ce soir.', 'Good evening, Anatole. It is not snowing tonight.'),
      L('anatole', '… Non.', '… No.') ], all: [
      L('aristide', 'Bonsoir, Anatole. Il ne neige pas, ce soir.', 'Good evening, Anatole. It is not snowing tonight.'),
      L('anatole', '… Non.', '… No.'),
      L('aristide', 'J’ai trois enveloppes. Toutes les trois au nom d’Aristide. Ne les mélangez pas.', 'I have three envelopes. All three to the name of Aristide. Do not mix them up.', 'give') ] }],
    ['barnabe', 5, { some: [
      L('barnabe', 'Petite. Tu mords toujours ?', 'Little one. Do you still bite?', undefined, 'rousse'),
      L('rousse', 'Ça dépend.', 'That depends.', undefined, 'barnabe') ], all: [
      L('barnabe', 'Petite. Tu mords toujours ?', 'Little one. Do you still bite?', undefined, 'rousse'),
      L('rousse', 'Ça dépend.', 'That depends.', undefined, 'barnabe'),
      L('barnabe', 'Ta mère m’a écrit, à moi aussi. Tous les hivers. Je dormais.', 'Your mother wrote to me as well. Every winter. I was asleep.', 'give', 'rousse'),
      L('rousse', '… Toute la vallée t’entendait dormir.', '… The whole valley could hear you sleep.', undefined, 'barnabe') ] }],
    ['hortense', 3, { some: [
      L('hortense', 'Ne vous dérangez pas. Je regarde.', 'Don’t mind me. I am watching.') ], all: [
      L('hortense', 'Un timbre. C’est pour un monsieur qui m’attend pour se coucher.', 'One stamp. It is for a gentleman who waits up for me.', 'give'),
      L('anatole', 'Et vous lui dites quoi ?', 'And what do you tell him?'),
      L('hortense', 'Bonne nuit.', 'Good night.') ] }] ],
  berthe: { some: [
    L('berthe', 'Et vous restez tous dehors, à la porte d’une maison chauffée ?', 'And you all stand out here, at the door of a heated house?') ], all: [
    L('berthe', 'Poussez-vous, il est encore chaud ! Je l’ai couvé depuis la gare.', 'Make way, it’s still warm! I sat on it all the way from the station.') ] },
  gaspard: { some: [], all: [
    L('gaspard', 'La Compagnie m’écrit que je suis à la retraite. Depuis quatre ans.', 'The Company writes that I am retired. Have been for four years.'),
    L('leon', 'Et vous allez arrêter ?', 'And are you going to stop?', undefined, 'gaspard'),
    L('gaspard', 'Arrêter quoi ? Je ne travaille plus.', 'Stop what? I don’t work any more.') ] },
  line: [
    L('gaspard', 'C’est toi, Églantine ? Demain, je dégage jusqu’au bout de la ligne. Il reste un siège.', 'Are you Églantine? Tomorrow I clear the line, right to the far end. There is a seat left.', undefined, 'rousse'),
    L('rousse', 'Elle est fermée, la ligne.', 'The line is closed.', undefined, 'gaspard'),
    L('gaspard', 'Aux trains. Pas à moi.', 'To trains. Not to me.', undefined, 'rousse') ],
  margot: { some: [
    L('leon', 'Il en a jeté d’autres ce soir, madame. J’en ai ramassé.', 'He threw some others away tonight, madam. I picked a few up.', 'post', 'margot'),
    L('margot', '« Margot, aujourd’hui, il ne neigeait pas. » … Il en manque.', '“Margot, today it was not snowing.” … Some are missing.', 'read', 'anatole'),
    L('anatole', 'Je les sais par cœur.', 'I know them by heart.', undefined, 'margot') ], all: [
    L('leon', 'Il en a jeté d’autres ce soir, madame. Je les ai toutes.', 'He threw some others away tonight, madam. I have them all.', 'post', 'margot'),
    L('margot', '« Margot, aujourd’hui, il ne neigeait pas. »', '“Margot, today it was not snowing.”', 'read', 'anatole'),
    L('anatole', 'Il y en a une par dimanche. Elles disent toutes la même chose.', 'There is one for every Sunday. They all say the same thing.', undefined, 'margot'),
    L('margot', 'Je les lirai toutes.', 'I will read them all.', 'give', 'anatole') ] },
  end: [
    L('anatole', 'Il a neigé, sur la route ?', 'Did it snow, on the way?', undefined, 'margot'),
    L('margot', 'Non.', 'No.', undefined, 'anatole'),
    L('margot', 'Vous pouvez éteindre, Anatole. Je suis là.', 'You can put it out now, Anatole. I am here.', undefined, 'anatole') ],
};
