// What people say. Short: each line gives a fact or hides one. The truth is never told by anybody, it is put together by Léon.
import type { Who } from '../cast/people.ts';
import type { World } from '../sim/world.ts';
import type { Actor, Show } from './show.ts';

export interface Line { who: Who; fr: string; en: string; /** What changes when it is said. */ then?: 'show' | 'give' | 'read' | 'fold' | 'train' | 'wake' }
interface Scene { room: string; /** Léon walks past here, or the fight is won. */ from: number | 'won'; lines: Line[]; cast(w: World): Actor[] }
const L = (who: Who, fr: string, en: string, then?: Line['then']): Line => ({ who, fr, en, then });

export const SCENES: Scene[] = [
  { room: '1-1', from: 7.0, cast: () => [{ who: 'anatole', x: 9.3, y: 11, face: -1 }], lines: [
    L('anatole', 'Voilà. J’ai fermé la porte. La poste, c’est fini.', 'There. I’ve locked the door. The post office is done.'),
    L('leon', 'Il reste une lettre dans le casier.', 'There is one letter left in the box.', 'show'),
    L('anatole', 'Une poste restante. Vingt ans qu’elle attend qu’on vienne la chercher.', 'Held for collection. Twenty years it has waited for someone to come.'),
    L('leon', '« Pour Margot, à la gare. » Quelqu’un l’a prévenue ?', '“For Margot, at the station.” Did anyone tell her?'),
    L('anatole', '… Non. Demain à six heures dix, le premier train emporte ce qui reste. Laisse-la partir avec.', '… No. Tomorrow at ten past six the first train takes whatever is left. Let it go.'),
    L('leon', 'Jusqu’à six heures dix, je suis encore facteur.', 'Until ten past six, I am still a postman.', 'fold') ] },
  { room: '2-1', from: 3.7, cast: () => [{ who: 'firmin', x: 5.45, y: 12, face: -1 }], lines: [
    L('firmin', 'C’est vous, tout ce bruit ? Je dors, moi, l’hiver.', 'Was that you, all that noise? Some of us sleep in winter.'),
    L('leon', 'C’était la montagne. Je porte une lettre à la gare.', 'That was the mountain. I am taking a letter to the station.'),
    L('firmin', 'En pleine nuit, par la route gelée ? Le dernier à avoir fait ça, c’était il y a vingt ans.', 'At night, on the frozen road? The last one who did that, it was twenty years ago.'),
    L('leon', 'Un facteur ?', 'A postman?'),
    L('firmin', 'Un facteur. Il est parti avec une lettre. Il est revenu avec la même.', 'A postman. He left with a letter. He came back with the same one.'),
    L('firmin', 'Il a dit qu’il neigeait trop. Il ne neigeait pas.', 'He said it was snowing too hard. It was not snowing.') ] },
  { room: '2-7', from: 'won', cast: (w) => [{ who: 'gaspard', x: Math.max(4, Math.min(22, w.boss!.x + (w.me.x > w.boss!.x ? 1.2 : -1.2))), y: 11, face: w.me.x > w.boss!.x ? 1 : -1 }], lines: [
    L('gaspard', 'Hein ? Quoi ? J’ai dormi ?', 'Huh? What? Was I asleep?'),
    L('leon', 'Vous, oui. Votre machine, non.', 'You were. Your machine was not.'),
    L('gaspard', 'Pardon, facteur. Je dégage la voie pour le six heures dix. C’est le dernier : la gare ferme aussi.', 'Sorry, postman. I am clearing the line for the ten past six. It is the last one: the station is closing too.'),
    L('leon', 'Et Margot ?', 'And Margot?'),
    L('gaspard', 'Elle part avec. Sa valise est déjà sur le quai.', 'She leaves with it. Her suitcase is already on the platform.'),
    L('gaspard', 'C’est drôle. Dans le temps, un facteur montait avec moi jusqu’à la gare, tous les dimanches.', 'Funny. In the old days a postman rode with me to the station, every Sunday.'),
    L('leon', 'Il n’y a pas de courrier, le dimanche.', 'There is no post on Sundays.'),
    L('gaspard', 'C’est ce que je lui disais.', 'That is what I used to tell him.') ] },
  { room: '3-7', from: 'won', cast: () => [], lines: [
    L('hortense', 'Assez. Tu creuses trop bien pour un repas.', 'Enough. You dig too well for a meal.'),
    L('leon', 'Je ne suis pas un repas. Je suis le facteur.', 'I am not a meal. I am the postman.'),
    L('hortense', 'Personne ne m’écrit. Moi, je regarde. Toutes les nuits.', 'Nobody writes to me. I watch. Every night.'),
    L('leon', 'Alors vous savez qui a écrit cette lettre.', 'Then you know who wrote this letter.', 'show'),
    L('hortense', 'Je sais deux lampes. Une à la gare, une à la poste. Chaque soir, chacune attend que l’autre s’éteigne.', 'I know two lamps. One at the station, one at the post office. Every evening, each waits for the other to go out.'),
    L('hortense', 'Depuis vingt ans.', 'For twenty years.'),
    L('leon', 'À la poste… Le soir, à la poste, il n’y a qu’Anatole.', 'At the post office… In the evening there is only Anatole.', 'fold') ] },
  { room: '4-6', from: 14.4, cast: () => [{ who: 'margot', x: 17.4, y: 11, face: -1 }], lines: [
    L('margot', 'La gare est fermée, jeune homme. Et le train arrive.', 'The station is closed, young man. And the train is coming.'),
    L('leon', 'Une lettre pour vous, madame. Elle a vingt ans de retard.', 'A letter for you, madam. It is twenty years late.', 'show'),
    L('margot', 'Cette écriture… Elle était sur tous mes colis.', 'This writing… It was on every parcel I ever got.', 'give'),
    L('margot', '« Margot, je vous ai apporté des milliers de lettres. Aucune n’était de moi. Celle-ci, si. »', '“Margot, I have brought you thousands of letters. Not one was from me. This one is.”', 'read'),
    L('margot', '« Je laisse ma lampe allumée. Venez quand vous voudrez. Anatole. »', '“I leave my lamp lit. Come whenever you like. Anatole.”'),
    L('leon', 'Votre train, madame.', 'Your train, madam.', 'train'),
    L('margot', 'Dites-moi, facteur. Sa lampe… elle est encore allumée ?', 'Tell me, postman. His lamp… is it still lit?', 'give'),
    L('leon', 'Tous les soirs.', 'Every evening.'),
    L('margot', 'Alors prenez ma valise. C’est dans l’autre sens.', 'Then take my suitcase. It is the other way.') ] },
];
export const EPILOGUE: Line[] = [L('margot', 'Vous pouvez éteindre, Anatole. Je suis là.', 'You can put it out now, Anatole. I am here.', 'wake')];
export const sceneOf = (room: string): Scene | undefined => SCENES.find((s) => s.room === room);
/** Everyone who lives in this room takes his place. */
export function settle(show: Show, w: World): void {
  const s = sceneOf(w.room.id); show.cast.list = s && (s.from !== 'won' || w.boss?.won) ? s.cast(w) : []; show.cast.bags = w.room.id === '4-6' ? [[18.5, 11]] : [];
}
