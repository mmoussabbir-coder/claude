// The whole story of the game, in the order it is told. One file, so that it can be read from end to end and kept
// logical. The truth behind it, and its rules, are in docs/LA_DOUBLURE.md: read them before changing a line.
//
// Every scene here stops the game: nobody has to read while playing. The only exceptions are the few words shouted
// during the last crossing (`shout`).

import type { CutsceneSpeakerId, Feeling, StoryProp } from '../types';
import type { StoryBeatDef, StoryDef } from '../worlds/asciiRooms';

type Pair = readonly [string, string];

/** What the player is after, chapter by chapter. Shown on the opening card, in the pause menu and in the notebook. */
export const GOALS: readonly Pair[] = [
  ['Remplacer Nova, juste pour ce soir', 'Stand in for Nova, just for tonight'],
  ['Comprendre pourquoi la soirée recommence', 'Find out why the evening starts again'],
  ['Savoir comment Nova est tombée', 'Find out how Nova fell'],
  ['Trouver la sortie', 'Find the way out'],
  ['Comprendre pourquoi Falot a coupé la lumière', 'Find out why Falot cut the lights'],
  ['Savoir ce que Pélagie a sur le cœur', 'Find out what weighs on Pélagie'],
  ['Trouver Anselme, qui tenait la corde', 'Find Anselme, who was holding the rope'],
  ['Savoir d’où vient ma lampe', 'Find out where my lamp comes from'],
  ['Trouver comment finit la pièce', 'Find out how the play ends'],
  ['Faire parler Miette', 'Get Miette to talk'],
  ['Retrouver la dernière page', 'Find the last page'],
  ['Traverser la salle et ouvrir la porte verte', 'Cross the house and open the green door'],
];

const by = (say: CutsceneSpeakerId) => (fr: string, en: string, feel?: Feeling): StoryBeatDef => ({ say, text: [fr, en], ...(feel ? { feel } : {}) });
/** The understudy: the player. She asks what the player would ask. */
const n = by('nova');
/** Anselme, the stage manager: formal, polite, and never quite answers. */
const a = by('anselme');
/** Pélagie, the dresser: warm, chatty, says things straight. */
const p = by('pelagie');
/** Falot, the fireman: shouts rules at first, then speaks low and short. */
const f = by('falot');
/** Miette, the prompter: whispers, hesitates, hides behind lines of the play. */
const m = by('miette');
const s = by('suzanne');
/** Suzanne, as long as nobody knows who she is. */
const lady = (fr: string, en: string, feel?: Feeling): StoryBeatDef => ({ ...s(fr, en, feel), name: ['La dame au parapluie', 'The lady with the umbrella'] }) as StoryBeatDef;
const picture = (name: string | null, sec: number): StoryBeatDef => ({ picture: name, sec });
const wait = (sec: number): StoryBeatDef => ({ wait: sec });
const knock = (...sec: number[]): StoryBeatDef[] => sec.map((q) => ({ fx: 'knock', sec: q }) as StoryBeatDef);
const open = (chapter: number, title: Pair, gap: number, cane = false): StoryBeatDef => {
  const no = 28 + chapter;
  const th = no % 10 === 1 ? 'st' : no % 10 === 2 ? 'nd' : no % 10 === 3 ? 'rd' : 'th';
  return { open: [`${no}e représentation`, `${no}${th} performance`], title, sub: GOALS[chapter - 1], gap, ...(cane ? { cane } : {}) };
};

/** What she knows already, in two pictures at most, before a performance opens: for whoever comes back after a week. */
const known = (...said: readonly (readonly [picture: string | null, fr: string, en: string])[]): StoryBeatDef[] => said.flatMap(([name, fr, en], i) => [
  ...(i && said[i - 1][0] === name ? [] : [picture(name, name ? 0.9 : 0.2)]),
  { ...n(fr, en), name: ['Ce que je sais déjà', 'What I know so far'] } as StoryBeatDef,
]).concat(picture(null, 0.3));

const scene = (id: string, title: Pair, roomId: string, at: readonly [number, number], beats: readonly (StoryBeatDef | StoryBeatDef[])[], o: { prop?: StoryProp; after?: string } = {}): StoryDef => ({ id, title, roomId, col: at[0], row: at[1], ...o, beats: beats.flat() });
/** One short cry while she crosses. */
const shout = (id: string, roomId: string, at: readonly [number, number], beat: StoryBeatDef): StoryDef => ({ id, title: ['La traversée', 'The crossing'], roomId, col: at[0], row: at[1], aside: true, beats: [beat] });

/* =============================================================== ACT ONE: the theatre */

const ONE: StoryDef[] = [
  scene('ld1_ouverture', ['La doublure', 'The understudy'], 'pw_c50_rideau', [4, 12], [
    picture('lever', 21),
    open(1, ['La Scène', 'The Stage'], 0.55),
    a('Allô ? Vous m’entendez ? Je suis Anselme, le régisseur. Je vous parle par le haut-parleur.', 'Hello? Can you hear me? I am Anselme, the stage manager. I am speaking to you through the loudspeaker.'),
    n('Oui. … Qu’est-ce que je suis ?', 'Yes. … What am I?', 'worry'),
    a('Un costume de théâtre, avec une lampe allumée dedans. C’est la lumière qui vous réveille. Un costume, ça ne demande qu’à jouer.', 'A stage costume, with a lit lamp inside. The light is what wakes you. All a costume ever wants is to play.', 'joy'),
    a('Nova, notre vedette, est souffrante. Et la salle est pleine. Vous êtes sa doublure : vous allez jouer à sa place.', 'Nova, our star, is unwell. And the house is full. You are her understudy: you will play in her place.', 'worry'),
    n('Je ne connais pas le texte.', 'I don’t know the lines.', 'worry'),
    a('Avancez vers la droite, jusqu’au bout. C’est juste pour ce soir, je vous le promets.', 'Go to the right, all the way to the end. It is just for tonight, I promise you.'),
  ]),
  scene('ld1_pelagie', ['Pélagie', 'Pélagie'], 'pw_c52_cour', [3, 9], [
    p('Bouge pas, ma puce, tu as une épingle dans la manche. Moi, c’est Pélagie. Je couds les costumes.', 'Hold still, sweetie, there’s a pin in your sleeve. I’m Pélagie. I sew the costumes.', 'joy'),
    n('Pourquoi j’ai un numéro dans le dos ?', 'Why is there a number on my back?'),
    p('Parce que des costumes comme le tien, j’en ai cousu plein. Si tu tombes, on met ta lampe sur le suivant, et tu repars.', 'Because I’ve sewn lots of costumes like yours. If you fall, we put your lamp on the next one, and off you go again.'),
    n('Et ma lampe, elle vient d’où ?', 'And my lamp, where does it come from?'),
    p('… Du magasin. Comme tout le reste. Allez, file !', '… From the store. Like everything else. Off you go!', 'worry'),
  ]),
  scene('ld1_miette', ['Miette', 'Miette'], 'pw_c53_trou', [4, 10], [
    m('Psst ! Ici, dans le trou. Je suis Miette, la souffleuse. Quand quelqu’un oublie son texte, je le lui souffle.', 'Psst! Down here, in the hole. I’m Miette, the prompter. When somebody forgets their lines, I whisper them.'),
    n('Qu’est-ce qu’elle a, Nova ?', 'What is wrong with Nova?'),
    m('Elle… Acte un, scène deux : « Il pleut sur le port. »', 'She… Act one, scene two: “It is raining on the harbour.”', 'worry'),
    n('Ce n’est pas une réponse.', 'That is not an answer.'),
    m('Non. C’est ce que je dis quand je ne veux pas répondre.', 'No. It’s what I say when I don’t want to answer.', 'sad'),
  ]),
  scene('ld1_porte', ['Derrière le décor', 'Behind the set'], 'pw_c54_porte', [4, 11], [
    a('Cette porte mène derrière le décor. Vous pouvez passer d’un côté à l’autre quand vous voulez.', 'This door leads behind the set. You may go from one side to the other whenever you like.'),
    a('Si vous voyez vos anciens costumes, assis derrière, n’ayez pas peur. Il leur reste un peu de votre lumière. Ils applaudissent.', 'If you see your old costumes sitting back there, do not be afraid. They still have a little of your light. They clap.'),
  ]),
  scene('ld1_tempete', ['La tempête', 'The storm'], 'pw_c65_tempete', [3, 11], [
    a('La scène de la tempête ! Dans la pièce, l’héroïne traverse la mer. Montez dans la barque, et restez dedans.', 'The storm scene! In the play, the heroine crosses the sea. Get in the boat, and stay in it.', 'joy'),
    p('Les vagues, c’est moi qui les tourne ! Tiens bien ton chapeau, ma puce !', 'I’m the one cranking the waves! Hold on to your hat, sweetie!', 'joy'),
  ]),
  scene('ld1_falot', ['Le pompier', 'The fireman'], 'pw_c57_peigne', [4, 11], [
    f('DU FEU ! Au feu ! Au… Ah. Non. C’est votre lampe.', 'FIRE! Fire! Fi… Ah. No. It is your lamp.', 'worry'),
    n('Je vous ai fait peur ?', 'Did I scare you?'),
    f('Brigadier Falot, pompier du théâtre ! Un pompier n’a pas peur ! Il… se méfie. De tout ce qui est allumé.', 'Fire Officer Falot, of this theatre! A fireman is not afraid! He is… wary. Of anything that is lit.', 'anger'),
    f('Ici, tout est en bois. Alors, article 12 : on ne court pas sur scène avec une lampe !', 'Everything here is made of wood. So, article 12: no running on stage with a lamp!', 'anger'),
    n('Mais le sol pique.', 'But the floor is all spikes.'),
    f('Ah. … Article 13 : quand le sol pique, on court. Je vous suis. Avec mon seau.', 'Ah. … Article 13: when the floor is all spikes, one runs. I will follow you. With my bucket.', 'worry'),
  ]),
  scene('ld1_portes', ['Ce soir-là', 'That night'], 'pw_c59_battantes', [6, 11], [
    f('Article 22 : on ne claque pas les portes !', 'Article 22: no slamming doors!', 'anger'),
    p('Elles claquent toutes seules, tes portes. Tout marche de travers, ici, depuis ce soir-là.', 'Your doors slam by themselves. Everything has gone wrong in here, since that night.'),
    n('Quel soir ?', 'Which night?'),
    p('… Tiens, une épingle.', '… Look, a pin.', 'worry'),
  ]),
  scene('ld1_rails', ['Le magasin', 'The store'], 'pw_c61_magasin', [3, 10], [
    n('Des costumes. Il y en a des dizaines. Ils sont tous à ma taille.', 'Costumes. There are dozens of them. They are all my size.', 'worry'),
    a('Nous sommes prévoyants, voilà tout.', 'We like to be prepared, that is all.', 'worry'),
    n('Vous avez dit : juste pour ce soir. Pourquoi il en faut autant ?', 'You said: just for tonight. Why do you need so many?'),
    a('Le public attend ! Dépêchez-vous, je vous prie.', 'The audience is waiting! Hurry, if you please.', 'worry'),
  ], { prop: 'store' }),
  scene('ld1_salut', ['Le salut', 'The bow'], 'pw_c63_salut', [55, 13], [
    a('C’est fini ! Bravo ! Avancez jusqu’au bord, et saluez.', 'It is over! Well done! Come up to the edge, and take your bow.', 'joy'),
    picture('salle', 0.8),
    { fx: 'applause', sec: 2 },
    n('Ils ne bougent pas.', 'They are not moving.'),
    picture('carton', 2.4),
    n('Ils sont en carton. Il n’y a personne, dans la salle.', 'They are cardboard. There is nobody in the house.', 'worry'),
    a('Les vrais gens sont partis, un soir. Nous avons fait ceux-là pour les remplacer.', 'The real people left, one evening. We made these to replace them.', 'sad'),
    n('J’ai fini. Je peux partir ?', 'I am done. May I leave?'),
    a('Reposez-vous. On recommence ce soir.', 'Get some rest. We start again tonight.'),
    n('Vous aviez dit : juste pour ce soir.', 'You said: just for tonight.'),
    a('Oui. Mais ici, c’est toujours ce soir.', 'Yes. But in here, it is always tonight.', 'sad'),
  ]),
];

const TWO: StoryDef[] = [
  scene('ld2_ouverture', ['Encore ce soir', 'Tonight again'], 'pw_d50_trappes', [1, 5], [
    known(
      ['carton', 'Hier, j’ai remplacé Nova, la vedette. Mais le public était en carton.', 'Yesterday I stood in for Nova, the star. But the audience was cardboard.'],
      ['carton', 'On m’avait dit : juste pour ce soir. Et ce soir recommence.', 'They told me: just for tonight. And tonight is starting again.'],
    ),
    open(2, ['Les Dessous', 'Below Stage'], 0.62),
    a('Bonsoir ! Je suis Anselme, le régisseur. Nova est souffrante, et la salle est —', 'Good evening! I am Anselme, the stage manager. Nova is unwell, and the house is —', 'joy'),
    n('Pleine. C’est juste pour ce soir. Vous m’avez déjà dit tout ça hier.', 'Full. It is just for tonight. You told me all that yesterday.'),
    a('Hier ? … Vous vous souvenez d’hier ?', 'Yesterday? … You remember yesterday?', 'worry'),
    n('Oui. Pourquoi on rejoue la même soirée ?', 'Yes. Why are we playing the same evening again?'),
    a('Passez par les dessous. C’est par là. Nous en parlerons plus tard.', 'Go through below stage. It is that way. We will talk about it later.', 'worry'),
  ]),
  scene('ld2_metronome', ['On fait semblant', 'We pretend'], 'pw_d1_battement', [3, 5], [
    m('Moi aussi, je me souviens d’hier. On se souvient tous. On fait semblant, pour ne pas faire de peine à Anselme.', 'I remember yesterday too. We all do. We pretend, so as not to upset Anselme.'),
    n('Semblant de quoi ?', 'Pretend what?'),
    m('Que Nova est juste un peu malade. Et qu’elle va revenir.', 'That Nova is only a little ill. And that she will come back.', 'sad'),
  ]),
  scene('ld2_magie', ['Onze heures dix', 'Ten past eleven'], 'pw_d51_double_fond', [4, 13], [
    f('Article 31 : tout lapin sorti d’un chapeau doit y rentrer avant minuit !', 'Article 31: any rabbit pulled out of a hat goes back in before midnight!', 'anger'),
    n('Il est quelle heure ?', 'What time is it?'),
    f('Onze heures dix. Il est toujours onze heures dix. Les horloges se sont arrêtées ce soir-là.', 'Ten past eleven. It is always ten past eleven. The clocks stopped that night.', 'worry'),
  ]),
  scene('ld2_mites', ['Les mites', 'The moths'], 'pw_d54_mites', [3, 11], [
    p('Attention, des mites ! Elles vont toujours vers la lumière. Donc vers toi. Fonce dedans, ça les brûle.', 'Watch out, moths! They always go for the light. So, for you. Dash into them, it burns them.', 'anger'),
  ]),
  scene('ld2_article7', ['Article 7', 'Article 7'], 'pw_d52_quatre_temps', [4, 10], [
    f('Article 7 : quand le spectacle est fini, on éteint la lampe !', 'Article 7: when the show is over, the lamp is put out!', 'anger'),
    a('Le spectacle n’est pas fini, brigadier.', 'The show is not over, officer.', 'worry'),
    f('Il n’est jamais fini ! Une étincelle, et tout brûle ! J’en rêve toutes les nuits !', 'It is never over! One spark, and everything burns! I dream of it every night!', 'anger'),
    n('Il vous est arrivé quelque chose ?', 'Did something happen to you?'),
    f('… Non. Rien. Circulez.', '… No. Nothing. Move along.', 'sad'),
  ]),
  scene('ld2_lapin', ['Le lapin', 'The rabbit'], 'pw_d56_lapin', [2, 13], [
    { fx: 'shake', sec: 0.5 },
    f('LE LAPIN ! Il s’est remonté tout seul !', 'THE RABBIT! He has wound himself up!', 'worry'),
    n('Il est énorme. Il vient d’où ?', 'He is enormous. Where does he come from?'),
    f('Du numéro de magie. Il a un ressort dans le ventre, et il saute sur tout ce qui brille. Donc sur vous.', 'From the magic act. He has a spring in his belly, and he jumps on anything that shines. So, on you.', 'worry'),
    f('Article 31 ! Il doit rentrer dans son chapeau avant minuit !', 'Article 31! He must go back into his hat before midnight!', 'anger'),
    n('Il est toujours onze heures dix.', 'It is always ten past eleven.'),
    f('Alors ça laisse un peu de temps. … Courez !', 'Then that leaves us some time. … Run!', 'worry'),
  ]),
  { id: 'duel_lapin', title: ['Dans le chapeau', 'In the hat'], roomId: 'pw_d56_lapin', col: -1, row: -1, beats: [
    f('Article 31 respecté. C’est la première fois.', 'Article 31 observed. It is the first time ever.', 'joy'),
    n('Il ne voulait pas me faire de mal. Il voulait juste de la lumière.', 'He did not mean to hurt me. He just wanted some light.'),
    f('Comme tout le monde ici, petite. Comme tout le monde.', 'Like everybody here, little one. Like everybody.', 'sad'),
  ] },
  scene('ld2_maison', ['Chez eux', 'Their place'], 'pw_d55_maison', [3, 50], [
    p('C’est ici qu’on habite. Un étage chacun.', 'This is where we live. One floor each.', 'joy'),
    n('Vous ne rentrez jamais chez vous ?', 'Don’t you ever go home?'),
    p('On peut pas, ma puce. Dès qu’on s’éloigne de ta lumière, on s’endort debout. C’est comme ça depuis ce soir-là.', 'We can’t, sweetie. As soon as we get away from your light, we fall asleep on our feet. It’s been like that since that night.', 'sad'),
    n('Alors, si je sortais, vous pourriez sortir avec moi ?', 'So if I went out, could you go out with me?'),
    p('… On n’y a jamais pensé. Allez, monte sur le plateau. Et reste dessus.', '… We never thought of that. Go on, get on the tray. And stay on it.', 'worry'),
  ]),
  scene('ld2_atelier', ['L’atelier de Pélagie', 'Pélagie’s workshop'], 'pw_d20_machine', [33, 5], [
    picture('atelier', 1),
    p('Assieds-toi. Je recouds ta manche.', 'Sit down. I’ll stitch your sleeve.'),
    n('C’est toi qui as fait tous ces costumes ?', 'Did you make all these costumes?'),
    p('Tous. Le tout premier, c’était la robe de Nova.', 'All of them. The very first was Nova’s dress.', 'sad'),
    n('Elle est vraiment malade, Nova ?', 'Is Nova really ill?'),
    p('Non. Ça, c’est ce que raconte Anselme.', 'No. That’s just what Anselme says.', 'worry'),
    n('Alors elle est où ?', 'Then where is she?'),
    p('Elle est tombée. Pendant la dernière scène. Et depuis, on recommence toujours la même soirée.', 'She fell. During the last scene. And since then, we keep starting the same evening again.', 'sad'),
    p('Je t’ai rien dit. Allez, debout.', 'You didn’t hear it from me. Go on, up you get.', 'worry'),
  ]),
];

const THREE: StoryDef[] = [
  scene('ld3_ouverture', ['Tout en haut', 'All the way up'], 'pw_e50_contrepoids', [1, 10], [
    known(
      ['atelier', 'Nova n’est pas malade. Elle est tombée, pendant la dernière scène. Depuis, ils rejouent tous la même soirée.', 'Nova is not ill. She fell, during the last scene. Ever since, they have all been playing the same evening.'],
      ['atelier', 'Personne ne veut me dire comment c’est arrivé. Alors je monte voir.', 'Nobody will tell me how it happened. So I am going up to see.'],
    ),
    open(3, ['Les Cintres', 'The Flies'], 0.7),
    a('Bonsoir. Nova est souffr—', 'Good evening. Nova is unw—'),
    n('Nova est tombée.', 'Nova fell.'),
    a('… Ce soir, on joue dans les cintres. C’est tout en haut, au-dessus de la scène.', '… Tonight we play in the flies. That is all the way up, above the stage.', 'worry'),
    n('C’est de là qu’elle est tombée ?', 'Is that where she fell from?'),
    a('Montez, je vous prie.', 'Go up, if you please.', 'sad'),
  ]),
  scene('ld3_mot', ['Le mot interdit', 'The forbidden word'], 'pw_e51_plafond', [4, 11], [
    m('Là-haut, il y a un mot qu’on ne dit pas. Dans tous les théâtres, il porte malheur.', 'Up here, there’s a word we never say. In every theatre, it brings bad luck.'),
    n('Quel mot ?', 'What word?'),
    m('Ça sert à attacher les choses. Ça commence par un C.', 'You tie things with it. It starts with an R.'),
    n('Corde ?', 'Rope?'),
    f('ARTICLE 40 ! Elle l’a dit ! Elle doit une tournée à tout le monde !', 'ARTICLE 40! She said it! She owes everybody a drink!', 'anger'),
    m('Ici, c’est pire qu’ailleurs. À cause de Nova.', 'In here it’s worse than anywhere else. Because of Nova.', 'sad'),
  ]),
  scene('ld3_metier', ['La dernière scène', 'The last scene'], 'pw_e53_deux_sacs', [4, 13], [
    n('Miette, c’est quoi, la dernière scène ?', 'Miette, what is the last scene?'),
    m('L’héroïne traverse toute la salle, en marchant sur un fil. Au-dessus du public. Sans filet.', 'The heroine crosses the whole house, walking on a wire. Above the audience. Without a net.'),
    n('Et Nova l’a fait ?', 'And Nova did it?'),
    m('Elle l’a commencé.', 'She started it.', 'sad'),
  ]),
  scene('ld3_ballon', ['Le ballon', 'The balloon'], 'pw_e57_ballon', [3, 13], [
    p('Voilà le ballon du deuxième acte. Je l’ai cousu dans vingt-six draps.', 'Here’s the balloon from act two. I sewed it out of twenty-six bed sheets.', 'joy'),
    n('Il est solide ?', 'Will it hold?'),
    p('Nova y montait à toutes les répétitions. Elle riait tout le long.', 'Nova rode in it at every rehearsal. She laughed the whole way.'),
    p('Si la route est bouchée, tombe au plafond et cours. Et dépêche-toi : le ballon continue sans toi !', 'If the way is blocked, fall up to the ceiling and run. And hurry: the balloon goes on without you!'),
  ]),
  scene('ld3_perches', ['Les mains gelées', 'Cold hands'], 'pw_e54_perches', [4, 12], [
    n('Elle avait peur, Nova ?', 'Was Nova afraid?'),
    p('Elle disait que non. Mais elle avait les mains gelées. Et elle regardait jamais en bas.', 'She said she wasn’t. But her hands were freezing. And she never looked down.', 'sad'),
  ]),
  scene('ld3_chaussure', ['La chaussure', 'The shoe'], 'pw_e55_corde', [19, 13], [
    n('Une chaussure rouge.', 'A red shoe.'),
    m('C’est la sienne. On n’a jamais osé la ramasser.', 'It’s hers. We never dared to pick it up.', 'sad'),
    n('Il n’y en a qu’une. Où est l’autre ?', 'There is only one. Where is the other?'),
    m('On ne l’a jamais trouvée.', 'We never found it.'),
    n('Je garde celle-là. Pour la lui rendre.', 'I am keeping this one. To give it back to her.'),
  ], { prop: 'shoe' }),
  scene('ld3_corde', ['Ce qui s’est passé', 'What happened'], 'pw_e56_vertige', [59, 13], [
    n('La corde partait d’ici. On voit encore la marque.', 'The rope started here. You can still see the mark.'),
    a('Elle était arrivée au milieu. Toute la salle regardait en l’air.', 'She had got to the middle. The whole house was looking up.', 'sad'),
    picture('ombre_loin', 5.2),
    a('Et puis, le noir. Quand la lumière est revenue, il n’y avait plus personne sur la corde.', 'And then, darkness. When the light came back, there was nobody on the rope.', 'sad'),
    n('Et en bas ?', 'And down below?'),
    a('Je n’ai pas regardé. Aucun de nous n’a osé regarder.', 'I did not look. None of us dared to look.', 'sad'),
    picture(null, 0.4),
    a('J’ai dit : demain, on recommence. Et on a recommencé.', 'I said: tomorrow, we start again. And we started again.', 'sad'),
    n('Moi, je ne veux plus recommencer. Je veux sortir d’ici.', 'I do not want to start again. I want to get out of here.'),
  ]),
];

const FOUR: StoryDef[] = [
  scene('ld4_ouverture', ['Dehors', 'Outside'], 'pw_f1_apesanteur', [1, 11], [
    known(
      ['ombre_loin', 'Nova marchait sur une corde, au-dessus du public. La lumière s’est éteinte. Quand elle est revenue, la corde était vide.', 'Nova was walking on a rope, above the audience. The lights went out. When they came back, the rope was empty.'],
      ['ombre_loin', 'Aucun d’eux n’a osé regarder en bas. Moi, je veux sortir d’ici.', 'None of them dared to look down. I want to get out of here.'],
    ),
    open(4, ['Les Vols', 'The Flying Act'], 0.78),
    a('Bonsoir. Ce soir —', 'Good evening. Tonight —'),
    n('Je ne joue pas. Où est la sortie ?', 'I am not playing. Where is the way out?'),
    a('Tout au bout, à droite, après les nuages. Mais vous n’avez pas de manteau. Et il pleut.', 'All the way to the right, past the clouds. But you have no coat. And it is raining.', 'worry'),
    n('Ça m’est égal.', 'I do not mind.'),
  ]),
  scene('ld4_lumiere', ['Interdit', 'Forbidden'], 'pw_f8_slalom', [3, 9], [
    f('Vous, là ! Où allez-vous avec cette lampe ?', 'You there! Where are you going with that lamp?', 'anger'),
    n('Dehors.', 'Outside.'),
    f('Par là ? Mais ce n’est que du bois et de la toile, jusqu’à la sortie ! Une étincelle, et tout y passe !', 'That way? It is all wood and canvas, right up to the exit! One spark, and it all goes up!', 'worry'),
    n('Je ferai attention.', 'I’ll be careful.'),
    f('C’est ce que j’avais dit aussi, moi.', 'That is what I said too.', 'sad'),
    f('… Je vous préviens. À la première fumée, je baisse le rideau de fer, et j’ouvre l’eau !', '… I am warning you. At the first smoke, I drop the iron curtain, and I turn on the water!', 'anger'),
  ]),
  scene('ld4_pluie', ['S’il pleut', 'If it rains'], 'pw_f51_volets', [3, 26], [
    m('Tu sors ? Pour de vrai ?', 'You’re leaving? For real?', 'joy'),
    m('Tu me diras s’il pleut toujours ? La dernière fois que j’ai vu dehors, il pleuvait.', 'Will you tell me if it’s still raining? The last time I saw outside, it was.', 'sad'),
  ]),
  scene('ld4_baisse', ['Tu es sûre ?', 'Are you sure?'], 'pw_f15_souffle', [3, 9], [
    p('Tu es sûre que tu veux voir la sortie, ma puce ?', 'Are you sure you want to see the way out, sweetie?', 'worry'),
    n('Oui. Pourquoi ?', 'Yes. Why?'),
    p('Pour rien. J’ai fait de mon mieux, tu sais.', 'No reason. I did my best, you know.', 'sad'),
  ]),
  scene('ld4_trapeze', ['Le filet', 'The net'], 'pw_f56_trapeze', [2, 9], [
    m('Les trapèzes ! Saute quand ça remonte : c’est lui qui te lance.', 'The trapezes! Jump as it swings up: it throws you.', 'joy'),
    n('Et si je tombe ?', 'And if I fall?'),
    m('Il y a un filet. Dans ce numéro-là, il y a toujours eu un filet.', 'There’s a net. In this act there has always been a net.'),
    n('Et sous la corde de Nova ?', 'And under Nova’s rope?'),
    wait(0.7),
    m('… Allez, c’est à toi.', '… Go on, you’re next.', 'sad'),
  ]),
  scene('ld4_evacuation', ['Évacuation', 'Evacuation'], 'pw_f52_evacuation', [3, 10], [
    f('DE LA FUMÉE ! La lampe a mis le feu !', 'SMOKE! The lamp has started a fire!', 'anger'),
    n('Mais non ! C’est la machine à fumée du cirque !', 'No! It’s the smoke machine from the circus!', 'worry'),
    f('Le rideau de fer ! L’eau ! Tout le monde dehors !', 'The iron curtain! The water! Everybody out!', 'worry'),
  ]),
  scene('ld4_brigadier', ['Halte !', 'Halt!'], 'pw_f57_falot', [2, 12], [
    f('Plus un pas ! J’éteins cette lampe, et tout le monde est sauvé !', 'Not one step further! I put out that lamp, and everybody is safe!', 'anger'),
    n('Il n’y a pas de feu, Falot ! Regardez !', 'There is no fire, Falot! Look!', 'worry'),
    f('Si on regarde, on perd du temps ! Et après, c’est trop tard ! Lance en position !', 'If one looks, one loses time! And then it is too late! Hose at the ready!', 'worry'),
  ]),
  { id: 'duel_falot', title: ['Plus d’eau', 'No more water'], roomId: 'pw_f57_falot', col: -1, row: -1, beats: [
    f('Plus d’eau… Et pas de feu.', 'No more water… And no fire.', 'worry'),
    n('Il n’y en a jamais eu.', 'There never was one.'),
    f('J’ai vu de la fumée, et j’ai perdu la tête. J’ai failli t’éteindre. Pour rien. Encore une fois.', 'I saw smoke, and I lost my head. I nearly put you out. For nothing. Once again.', 'sad'),
    n('Encore une fois ?', 'Once again?'),
    f('… Pousse la barre du milieu, petite. Mais derrière, ce n’est pas ce que tu crois.', '… Push the bar in the middle, little one. But behind it, things are not what you think.', 'sad'),
  ] },
  scene('ld4_rue', ['La rue', 'The street'], 'pw_f54_rue', [38, 12], [
    picture('rue', 2.6),
    n('La rue ! Une gare. Un café. Il pleut.', 'The street! A station. A café. It is raining.', 'joy'),
    n('C’est bizarre. La pluie ne mouille pas.', 'That is odd. The rain is not wet.', 'worry'),
    picture('peinte', 2.6),
    n('C’est une toile. Tout est peint.', 'It is a canvas. It is all painted.', 'sad'),
    p('C’est moi qui l’ai peinte. Je voulais que tu aies un dehors. Pour te faire plaisir.', 'I painted it. I wanted you to have an outside. To make you happy.', 'sad'),
    n('Et la vraie sortie ?', 'And the real way out?'),
    p('Une porte verte, tout au bout de la salle, de l’autre côté des fauteuils.', 'A green door, at the far end of the house, on the other side of the seats.'),
    n('Alors j’y vais.', 'Then I’m going.'),
    p('Tes fils s’arrêtent au bord de la scène, ma puce. Il y a qu’un chemin pour toi, par en haut : la corde. Comme Nova.', 'Your strings stop at the edge of the stage, sweetie. There’s only one way for you, up above: the rope. Like Nova.', 'worry'),
    n('Si je comprends pourquoi elle est tombée, je pourrai passer sans tomber.', 'If I understand why she fell, I can cross without falling.'),
    p('… Alors commence par Falot. C’est lui qui a coupé la lumière, ce soir-là.', '… Then start with Falot. He’s the one who cut the lights, that night.', 'sad'),
    wait(0.6),
    ...knock(0.9, 0.9, 1.2),
    n('Trois coups ? Le spectacle est fini. Qui frappe ?', 'Three knocks? The show is over. Who is knocking?'),
    a('… Je n’ai rien entendu. Bonne nuit.', '… I heard nothing. Good night.', 'worry'),
  ]),
];

/* =============================================================== ACT TWO: under the posters */

const FIVE: StoryDef[] = [
  scene('ld5_ouverture', ['Les affiches', 'The posters'], 'pw_g1_chaine', [1, 13], [
    known(
      ['peinte', 'La rue était peinte. La vraie sortie est la porte verte, au bout de la salle. Et je ne peux y aller que par la corde.', 'The street was painted. The real way out is the green door, at the end of the house. And the rope is my only way there.'],
      ['peinte', 'Pour passer sans tomber, je dois savoir pourquoi Nova est tombée. Je commence par Falot.', 'To cross without falling, I must know why Nova fell. I am starting with Falot.'],
    ),
    open(5, ['L’Imprimerie', 'The Print Works'], 0.86),
    n('Où est passé le décor ?', 'What happened to the set?'),
    a('Bonsoir. Le Colleur a mis des affiches partout. Sur les murs, sur le sol. C’est moi qui le lui ai demandé.', 'Good evening. The Bill Poster has put posters everywhere. On the walls, on the floor. I asked him to.'),
    n('Pour cacher la porte verte.', 'To hide the green door.'),
    a('Pour cacher un endroit dangereux. Une personne est déjà tombée, là-bas. Cela suffit.', 'To hide a dangerous place. One person has already fallen there. That is enough.', 'sad'),
    n('Je cherche Falot.', 'I am looking for Falot.'),
  ]),
  scene('ld5_date', ['La même date', 'The same date'], 'pw_g2_contre', [3, 13], [
    n('Toutes les affiches ont la même date.', 'All the posters have the same date.'),
    m('C’est normal. Ici, c’est toujours le même soir.', 'That’s normal. In here, it’s always the same evening.'),
    n('Et dehors ?', 'And outside?'),
    m('Dehors ? … Je ne me suis jamais posé la question.', 'Outside? … I never asked myself that.', 'worry'),
  ]),
  scene('ld5_ciseaux', ['Les ciseaux', 'The scissors'], 'pw_g55_ciseaux', [2, 9], [
    p('Mes ciseaux se sont sauvés ! Quand ils foncent sur toi, saute : ils vont se planter dans le mur.', 'My scissors have run away! When they charge at you, jump: they’ll get stuck in the wall.', 'worry'),
  ]),
  scene('ld5_coquille', ['L’auteur', 'The author'], 'pw_g51_epreuves', [3, 12], [
    n('« La Traversée, une pièce de B. Corvin. » C’est qui ?', '“The Crossing, a play by B. Corvin.” Who is that?'),
    m('L’auteur. Un monsieur très célèbre.', 'The author. A very famous gentleman.', 'worry'),
    n('Tu l’as déjà vu ?', 'Have you ever seen him?'),
    m('Moi ? Non. Personne. Il est très… timide.', 'Me? No. Nobody has. He is very… shy.', 'worry'),
  ]),
  scene('ld5_colleur', ['L’homme au seau', 'The man with the bucket'], 'pw_g11_laminoir', [3, 13], [
    n('Il y a un homme avec un seau. Il me suit.', 'There is a man with a bucket. He is following me.'),
    f('C’est le Colleur. Il ne parle pas. Il colle ce qu’Anselme lui dit de coller.', 'That is the Bill Poster. He does not talk. He pastes what Anselme tells him to paste.'),
    f('Je t’attends au bout, dans le fumoir. On sera tranquilles pour parler.', 'I will wait for you at the end, in the smoking room. We can talk there in peace.', 'sad'),
  ]),
  scene('ld5_aveu', ['Falot raconte', 'Falot’s story'], 'pw_g54_fumoir', [17, 12], [
    f('Assieds-toi, petite. Je te dois des excuses. Et une explication.', 'Sit down, little one. I owe you an apology. And an explanation.', 'sad'),
    n('C’est vous qui avez coupé la lumière, ce soir-là ?', 'Are you the one who cut the lights, that night?'),
    f('Oui. Je fumais dans les coulisses. J’avais posé ma cigarette. Une minute, pas plus.', 'Yes. I was smoking in the wings. I had put down my cigarette. One minute, no more.', 'sad'),
    f('J’ai senti le brûlé. J’ai cru que le théâtre prenait feu. Alors j’ai fait tomber le rideau de fer.', 'I smelled burning. I thought the theatre was on fire. So I dropped the iron curtain.', 'worry'),
    picture('ombre_falot', 4),
    f('En tombant, il coupe le courant. Tout s’est éteint. Et elle, elle était là-haut, sur la corde.', 'When it falls, it cuts the power. Everything went dark. And she was up there, on the rope.', 'sad'),
    n('Il y avait vraiment le feu ?', 'Was there really a fire?'),
    f('Non. Il y avait juste ma cigarette.', 'No. There was just my cigarette.', 'sad'),
    f('Elle est tombée dans le noir, à cause de moi. Je ne l’ai jamais dit à personne.', 'She fell in the dark, because of me. I never told anybody.', 'sad'),
    f('Depuis, dès que je vois une flamme, je perds la tête. Hier, j’ai vu de la fumée, et j’ai tout recommencé. Sur toi.', 'Ever since, when I see a flame, I lose my head. Yesterday I saw smoke, and I did it all over again. To you.', 'sad'),
    n('Je ne vous en veux pas.', 'I am not angry with you.'),
    picture(null, 0.5),
    n('Vous l’avez vue tomber ?', 'Did you see her fall?'),
    f('Non. Personne ne l’a vue. … Demande à Pélagie. Elle aussi, elle a quelque chose sur le cœur.', 'No. Nobody did. … Ask Pélagie. There is something weighing on her too.', 'sad'),
  ], { prop: 'falot' }),
];

const SIX: StoryDef[] = [
  scene('ld6_ouverture', ['Falot n’a rien dit', 'Falot said nothing'], 'pw_h1_lisiere', [1, 13], [
    known(
      ['ombre_falot', 'Falot a cru que le théâtre brûlait. Il a coupé la lumière, et Nova était sur la corde. Il croit que c’est sa faute.', 'Falot thought the theatre was on fire. He cut the lights, and Nova was on the rope. He thinks it was his fault.'],
      ['ombre_falot', 'Mais il ne l’a pas vue tomber. Pélagie sait peut-être autre chose.', 'But he did not see her fall. Pélagie may know something else.'],
    ),
    open(6, ['Les Palissades', 'The Hoardings'], 0.94),
    a('Bonsoir. Qu’est-ce que Falot vous a raconté ?', 'Good evening. What did Falot tell you?', 'worry'),
    n('Rien.', 'Nothing.'),
    a('Très bien.', 'Very good.'),
    n('Je cherche Pélagie.', 'I am looking for Pélagie.'),
    a('Elle est au bout, derrière toutes ces affiches. Bonne chance.', 'She is at the far end, behind all these posters. Good luck.', 'worry'),
  ]),
  scene('ld6_visage', ['Son vrai nom', 'Her real name'], 'pw_h3_diagonale', [3, 13], [
    n('C’est elle, sur l’affiche ? C’est Nova ?', 'Is that her, on the poster? Is that Nova?'),
    m('Oui. Nova, c’était son nom de scène. En vrai, elle s’appelait Suzanne.', 'Yes. Nova was her stage name. Her real name was Suzanne.', 'sad'),
    n('Elle avait quel âge ?', 'How old was she?'),
    m('Vingt-trois ans.', 'Twenty-three.', 'sad'),
  ]),
  scene('ld6_trente', ['Trente-quatre affiches', 'Thirty-four posters'], 'pw_h50_affiches', [4, 12], [
    n('Il y a trente-quatre affiches, l’une sur l’autre.', 'There are thirty-four posters, one on top of the other.'),
    f('Une par soirée. C’est notre trente-quatrième.', 'One for each evening. This is our thirty-fourth.'),
    n('Celle du dessous est toute jaune. On dirait qu’elle a trente-quatre ans.', 'The one at the bottom is all yellow. It looks thirty-four years old.'),
    f('Trente-quatre ans ? Mais non. C’est l’humidité.', 'Thirty-four years? Come on. It is the damp.', 'worry'),
  ]),
  scene('ld6_colle', ['« Dernière demain »', '“Last show tomorrow”'], 'pw_h8_tempo', [3, 13], [
    n('Pourquoi c’est écrit « Dernière demain » sur toutes les affiches ?', 'Why does every poster say “Last show tomorrow”?'),
    m('C’est Anselme qui le demande. Comme ça, on croit toujours que c’est bientôt fini.', 'Anselme asks for it. That way, we always think it’s nearly over.', 'sad'),
  ]),
  scene('ld6_machine', ['Trois fois', 'Three times'], 'pw_h55_machine', [2, 13], [
    p('Attention ! Ma machine s’est emballée ! Elle veut te recoudre !', 'Look out! My machine has run away! It wants to sew you up again!', 'worry'),
    n('Mais je ne suis pas décousue.', 'But I’m not torn.'),
    p('Je sais ! Depuis ce soir-là, je recouds tout, même ce qui tient. Elle a pris l’habitude.', 'I know! Ever since that night, I sew everything again, even what holds. It got into the habit.', 'sad'),
    p('Quand l’aiguille se coince, coupe le fil !', 'When the needle gets stuck, cut the thread!'),
  ]),
  { id: 'duel_machine', title: ['Plus de fil', 'Out of thread'], roomId: 'pw_h55_machine', col: -1, row: -1, beats: [
    p('Elle s’arrête. … Elle s’était jamais arrêtée.', 'It’s stopping. … It never stopped before.', 'sad'),
    n('Pourquoi tu recouds toujours tout ?', 'Why do you always sew everything again?'),
    p('Parce qu’une fois, une seule, j’ai mal cousu. … Viens. Je vais te raconter.', 'Because once, just once, I sewed something wrong. … Come. I’ll tell you.', 'sad'),
  ] },
  scene('ld6_aveu', ['Pélagie raconte', 'Pélagie’s story'], 'pw_h53_ourlet', [17, 12], [
    p('Lève le bras, ma puce. Voilà.', 'Lift your arm, sweetie. There.'),
    n('Falot dit que Nova est tombée à cause de lui.', 'Falot says that Nova fell because of him.'),
    p('Falot ? Mais non. C’est à cause de moi.', 'Falot? No, no. It was because of me.', 'sad'),
    p('On répétait toujours en pantalon. La robe, elle l’a mise que le dernier soir. Elle était trop longue. De deux doigts.', 'We always rehearsed in trousers. She only wore the dress on the last night. It was too long. By two fingers.', 'sad'),
    picture('ombre_pelagie', 3.6),
    p('Je l’ai vu. Et j’ai rien dit, parce qu’il fallait entrer en scène. Elle a marché sur l’ourlet, et elle est tombée.', 'I saw it. And I said nothing, because she was due on stage. She stepped on the hem, and she fell.', 'sad'),
    n('Tu l’as vue marcher dessus ?', 'Did you see her step on it?'),
    p('Non. Il faisait noir. Mais qu’est-ce que tu veux que ce soit d’autre ?', 'No. It was dark. But what else could it be?', 'worry'),
    picture(null, 0.5),
    p('Depuis, je recouds tout. Trois fois. Même ce qui est pas décousu.', 'Ever since, I sew everything again. Three times. Even what isn’t torn.', 'sad'),
    p('Quoique… La corde a bougé, juste avant. Et c’est Anselme qui tenait la corde.', 'Although… The rope moved, just before. And Anselme was holding the rope.', 'worry'),
  ], { prop: 'pelagie' }),
];

const SEVEN: StoryDef[] = [
  scene('ld7_ouverture', ['La voix', 'The voice'], 'pw_i1_prise', [1, 13], [
    known(
      ['ombre_pelagie', 'Pélagie avait fait la robe trop longue. Elle croit que Nova a marché dessus. Mais elle non plus n’a rien vu.', 'Pélagie had made the dress too long. She thinks Nova stepped on it. But she did not see anything either.'],
      ['ombre_pelagie', 'Elle dit que la corde a bougé. Et c’est Anselme qui la tenait.', 'She says the rope moved. And Anselme was the one holding it.'],
    ),
    open(7, ['Les Enseignes', 'The Signs'], 1.04),
    a('Bonsoir. Ce soir, nous jouons sur le toit. Attention à l’électricité.', 'Good evening. Tonight we play on the roof. Mind the electricity.'),
    n('Anselme, je ne vous ai jamais vu. J’entends seulement votre voix. Vous êtes où ?', 'Anselme, I have never seen you. I only hear your voice. Where are you?'),
    a('Dans la régie. Tout au bout du toit. Mais c’est fermé.', 'In the control room. At the far end of the roof. But it is locked.', 'worry'),
    n('J’arrive.', 'I am coming.'),
  ]),
  scene('ld7_courant', ['Ça chatouille', 'It tickles'], 'pw_i2_jaillissement', [3, 13], [
    f('Tu es passée dans le courant ! Ça ne t’a rien fait ?', 'You went through the current! Did it not hurt you?', 'worry'),
    n('Je suis une lampe. Ça chatouille.', 'I am a lamp. It tickles.'),
    f('C’est vrai. Et la tienne, elle n’a jamais grillé. Pas une seule fois. C’est solide, une lampe de… Enfin. Tant mieux.', 'True. And yours has never blown. Not once. It is sturdy, a lamp from… Never mind. Good.', 'worry'),
  ]),
  scene('ld7_ville', ['Le train', 'The train'], 'pw_i51_facade', [3, 27], [
    n('J’entends un train.', 'I hear a train.'),
    m('Il passe à onze heures dix, à la fin de chaque soirée. On l’entend, mais on ne le voit jamais.', 'It goes by at ten past eleven, at the end of every evening. We hear it, but we never see it.'),
    n('Alors il y a encore quelqu’un, dehors.', 'So there is still somebody, outside.'),
  ]),
  scene('ld7_mains', ['Les gants', 'The gloves'], 'pw_i10_rythme', [2, 4], [
    n('Pourquoi Anselme se cache ?', 'Why does Anselme hide?'),
    p('Il a honte. Il porte des gants depuis ce soir-là. Il les enlève même pas pour manger.', 'He’s ashamed. He has worn gloves since that night. He doesn’t even take them off to eat.', 'sad'),
  ]),
  scene('ld7_treuils', ['C’est fermé', 'It is closed'], 'pw_i55_treuils', [2, 13], [
    a('N’avancez plus. Je vous en prie.', 'Do not come any closer. I beg you.', 'worry'),
    n('Vous avez peur de moi, Anselme ?', 'Are you afraid of me, Anselme?'),
    a('J’ai peur pour vous. Cette fois, je ne lâcherai pas. J’ai des treuils.', 'I am afraid for you. This time, I will not let go. I have winches.', 'sad'),
  ]),
  { id: 'duel_treuil', title: ['Lâchez', 'Let go'], roomId: 'pw_i55_treuils', col: -1, row: -1, beats: [
    a('… Vous les avez tous coupés.', '… You have cut them all.', 'sad'),
    n('Vous me teniez trop fort.', 'You were holding me too tight.'),
    a('Une fois, je n’ai pas tenu assez fort. … La porte est ouverte. Entrez.', 'Once, I did not hold tight enough. … The door is open. Come in.', 'sad'),
  ] },
  scene('ld7_aveu', ['Anselme raconte', 'Anselme’s story'], 'pw_i53_regie', [17, 12], [
    a('Vous êtes montée jusqu’ici. Personne ne monte jamais.', 'You came all the way up. Nobody ever comes up.', 'worry'),
    n('Falot dit que c’est sa faute. Pélagie dit que c’est la sienne.', 'Falot says it was his fault. Pélagie says it was hers.'),
    a('Ils se trompent tous les deux. Regardez mes mains.', 'They are both wrong. Look at my hands.', 'sad'),
    a('C’est moi qui tenais la corde. J’avais une seule chose à faire : ne pas lâcher.', 'I was the one holding the rope. I had one thing to do: not let go.', 'sad'),
    picture('ombre_anselme', 4.4),
    a('Elle a tiré, d’un coup. Ça m’a brûlé les mains. J’ai lâché. Et au bout, il n’y avait plus personne.', 'It pulled, all at once. It burned my hands. I let go. And there was nobody at the end of it.', 'sad'),
    picture(null, 0.5),
    n('Et après ?', 'And then?'),
    a('Après, j’ai laissé une lampe allumée au milieu de la scène. Tant qu’elle brûle, la soirée n’est pas finie.', 'Then I left a lamp burning in the middle of the stage. As long as it burns, the evening is not over.', 'sad'),
    a('Et tant que la soirée n’est pas finie, Nova n’est pas morte.', 'And as long as the evening is not over, Nova is not dead.', 'sad'),
    n('Une lampe. … Comme la mienne ?', 'A lamp. … Like mine?', 'worry'),
    a('… Il est tard. Allez dormir, s’il vous plaît.', '… It is late. Go to sleep, please.', 'worry'),
  ], { prop: 'anselme' }),
];

const EIGHT: StoryDef[] = [
  scene('ld8_ouverture', ['Du magasin', 'From the store'], 'pw_j1_selecteur', [1, 13], [
    known(
      ['ombre_anselme', 'Anselme a lâché la corde. Il croit que Nova est morte à cause de lui.', 'Anselme let go of the rope. He thinks Nova died because of him.'],
      ['ombre_anselme', 'Alors il a laissé une lampe allumée, pour que la soirée ne finisse jamais. Moi aussi, j’ai une lampe.', 'So he left a lamp burning, to keep the evening from ever ending. I have a lamp too.'],
    ),
    open(8, ['Le Guichet', 'The Box Office'], 1.16),
    n('Bonsoir, Anselme. Ma lampe, elle vient d’où ?', 'Good evening, Anselme. My lamp, where does it come from?'),
    a('Du magasin. Comme tout le reste.', 'From the store. Like everything else.', 'worry'),
    n('Au magasin, il n’y a que des costumes. J’y suis passée.', 'There are only costumes in the store. I have been there.'),
    a('… Ne cherchez pas. Je vous le demande. J’ai dit au Colleur de ne laisser passer personne.', '… Do not look. I am asking you. I told the Bill Poster to let nobody through.', 'worry'),
    n('Et la lampe que vous avez laissée ? Si quelqu’un l’éteint, la soirée finit ? Vous pourrez tous sortir ?', 'And the lamp you left burning? If somebody puts it out, the evening ends? You can all leave?'),
    a('Oui. C’est bien pour cela que je l’ai cachée.', 'Yes. That is exactly why I hid it.', 'sad'),
  ]),
  scene('ld8_carte', ['La carte postale', 'The postcard'], 'pw_j50_ferme', [4, 11], [
    m('Regarde ! Une carte postale. Quelqu’un l’a glissée sous la porte verte. Le vent l’a poussée jusqu’ici.', 'Look! A postcard. Somebody slipped it under the green door. The wind blew it all the way here.', 'joy'),
    n('« Votre théâtre est fermé depuis trente-six ans. Mais il y a toujours de la lumière sous la porte. Signé : S. »', '“Your theatre has been closed for thirty-six years. But there is still light under the door. Signed: S.”'),
    m('Trente-six ans ? Mais on a joué trente-six soirs !', 'Thirty-six years? But we have played thirty-six evenings!', 'worry'),
    n('Alors, chaque fois qu’on joue un soir ici, il passe une année dehors.', 'So each time we play one evening in here, a year goes by outside.'),
    m('… Oh.', '… Oh.', 'sad'),
  ]),
  scene('ld8_froid', ['Quelque chose de courageux', 'Something brave'], 'pw_j51_etages', [1, 5], [
    n('Personne ne veut me dire d’où vient ma lampe.', 'Nobody will tell me where my lamp comes from.'),
    f('C’est qu’on a peur, petite. Peur de ce que tu feras quand tu le sauras.', 'That is because we are afraid, little one. Afraid of what you will do once you know.', 'sad'),
    n('Qu’est-ce que je ferai ?', 'What will I do?'),
    f('Quelque chose de courageux. Je te connais, maintenant.', 'Something brave. I know you, by now.', 'sad'),
  ]),
  scene('ld8_mites', ['Quand je m’en vais', 'When I leave'], 'pw_j14_cheminee', [3, 28], [
    n('Miette, quand je ne suis pas là et que vous dormez debout, vous rêvez ?', 'Miette, when I am not there and you sleep on your feet, do you dream?'),
    m('Non. Ta lumière s’en va, ta lumière revient. Entre les deux, il n’y a rien.', 'No. Your light goes, your light comes back. In between, there is nothing.'),
    m('Enfin… Si la carte dit vrai, entre les deux, il y a une année.', 'Well… If the postcard is right, in between, there is a year.', 'sad'),
  ]),
  scene('ld8_colleur', ['Le Colleur', 'The Bill Poster'], 'pw_j54_colleur', [2, 13], [
    n('Laissez-moi passer. Je veux savoir d’où je viens.', 'Let me through. I want to know where I come from.'),
    wait(0.7),
    a('Il ne vous répondra pas. Il recouvre ce que je ne peux plus regarder. Je suis désolé.', 'He will not answer. He covers up whatever I can no longer bear to look at. I am sorry.', 'sad'),
  ]),
  { id: 'duel_colleur', title: ['La première affiche', 'The first poster'], roomId: 'pw_j54_colleur', col: -1, row: -1, beats: [
    { fx: 'shake', sec: 0.6 },
    n('Il s’arrête. Il me donne une affiche.', 'He has stopped. He is giving me a poster.'),
    m('C’est la toute première ! Celle du soir de Nova. Il l’avait gardée sur lui.', 'It’s the very first one! From Nova’s night. He had kept it on him.', 'joy'),
    n('On voit Nova, sur sa corde. Au bout, il y a la porte verte.', 'You can see Nova, on her rope. At the end of it, there is the green door.'),
    n('Et sur la scène, il y a une lampe. Elle a la même lumière que moi.', 'And on the stage, there is a lamp. It has the same light as me.', 'worry'),
  ] },
  scene('ld8_servante', ['La lampe', 'The lamp'], 'pw_j53_affiche', [26, 12], [
    n('Ma lampe ne vient pas du magasin. La lampe d’Anselme… c’est moi.', 'My lamp does not come from the store. Anselme’s lamp… is me.', 'worry'),
    f('Oui, petite. On le savait tous. Anselme ne voulait pas qu’on te le dise.', 'Yes, little one. We all knew. Anselme did not want us to tell you.', 'sad'),
    f('Le soir, quand un théâtre ferme, on laisse toujours une lampe au milieu de la scène. Anselme n’a jamais éteint la nôtre.', 'At night, when a theatre closes, one lamp is always left in the middle of the stage. Anselme never put ours out.'),
    picture('servante', 10.5),
    f('Alors la soirée ne s’est jamais finie. On a rejoué la pièce vingt-huit fois, sans Nova. On s’arrêtait toujours avant la dernière scène.', 'So the evening never ended. We played the play twenty-eight times, without Nova. We always stopped before the last scene.', 'sad'),
    f('Il manquait quelqu’un pour la jouer. Un soir, on a mis la lampe sur un costume.', 'Somebody was missing to play it. One evening, we put the lamp on a costume.'),
    picture('abat_jour', 8),
    n('Et je me suis réveillée.', 'And I woke up.'),
    n('Alors, c’est moi qui vous garde enfermés.', 'So I am the one who keeps you locked in.', 'sad'),
    f('Non, petite. C’est nous qui n’avons jamais osé finir la soirée.', 'No, little one. We are the ones who never dared to end the evening.', 'sad'),
    n('Si je m’éteins, vous serez libres ?', 'If I go out, will you be free?'),
    f('Oui. Au début, c’est tout ce que je voulais. Et maintenant, je n’en ai plus du tout envie.', 'Yes. At first, that was all I wanted. And now, I do not want it at all.', 'sad'),
    picture(null, 0.6),
    f('Il y a peut-être un autre moyen. Jouer la dernière scène. Traverser toute la salle, jusqu’à la porte verte, et l’ouvrir.', 'There may be another way. Play the last scene. Cross the whole house, up to the green door, and open it.'),
    n('Comment elle finit, la pièce ?', 'How does the play end?'),
    f('Je ne sais pas. On ne l’a jamais finie. Cherche dans le manuscrit.', 'I do not know. We never finished it. Look in the manuscript.'),
    wait(0.5),
    ...knock(1.2, 1.2, 1.4),
  ], { prop: 'falot' }),
];

/* =============================================================== ACT THREE: in the manuscript */

const NINE: StoryDef[] = [
  scene('ld9_ouverture', ['Sous les affiches', 'Under the posters'], 'pw_k1_lac', [1, 11], [
    known(
      ['servante', 'La lampe d’Anselme, c’est moi. Tant que je brûle, ils restent enfermés. Et à chaque soirée, une année passe dehors.', 'Anselme’s lamp is me. As long as I burn, they stay locked in. And with every evening, a year goes by outside.'],
      ['servante', 'Je peux m’éteindre. Ou trouver comment finit la pièce, et la jouer jusqu’au bout.', 'I can go out. Or I can find how the play ends, and act it to the end.'],
    ),
    open(9, ['La Marge', 'The Margin'], 1.28),
    n('Il n’y a plus d’affiches. Il n’y a plus de murs non plus.', 'The posters are gone. The walls are gone too.'),
    a('Bonsoir. Vous savez tout, maintenant. Alors j’ai fait tout enlever. Il ne reste que le texte de la pièce.', 'Good evening. You know everything now. So I had it all taken down. Only the words of the play are left.', 'sad'),
    n('Alors je vais le lire jusqu’à la dernière page.', 'Then I will read it to the last page.'),
    m('Prends mon buvard ! Il sèche l’encre. Tu me le rendras après.', 'Take my blotter! It dries the ink. Give it back to me afterwards.', 'joy'),
  ]),
  scene('ld9_courses', ['La même écriture', 'The same handwriting'], 'pw_k50_bavures', [4, 10], [
    n('Quelqu’un a fait sa liste de courses dans la marge. « Du lait. De l’encre. À manger pour le chat. »', 'Somebody wrote a shopping list in the margin. “Milk. Ink. Food for the cat.”'),
    m('Ce monsieur Corvin avait un chat, sans doute.', 'I suppose Mr Corvin had a cat.', 'worry'),
    n('Il a la même écriture que toi, Miette.', 'He has the same handwriting as you, Miette.'),
    m('Ah bon ? Oh, tu sais, une écriture…', 'Really? Oh, you know, handwriting…', 'worry'),
  ]),
  scene('ld9_falot', ['L’article 7', 'Article 7'], 'pw_k51_interligne', [4, 10], [
    f('J’ai barré l’article 7 de mon règlement. Celui qui dit d’éteindre la lampe.', 'I crossed out article 7 in my rule book. The one about putting out the lamp.'),
    n('Merci, Falot.', 'Thank you, Falot.'),
    f('Au crayon, hein. On ne sait jamais.', 'In pencil, mind you. You never know.', 'worry'),
  ]),
  scene('ld9_rature', ['Le stylo', 'The pen'], 'pw_k52_rature', [3, 10], [
    n('Anselme ! Quelqu’un raye la page !', 'Anselme! Somebody is crossing out the page!', 'worry'),
    a('C’est mon stylo. Je ne veux pas que vous lisiez la fin.', 'It is my pen. I do not want you to read the ending.', 'sad'),
  ]),
  scene('ld9_nuit', ['Tu as peur ?', 'Are you afraid?'], 'pw_k15_tour', [4, 19], [
    p('Dis, ma puce. T’éteindre, ça te fait peur ?', 'Tell me, sweetie. Going out, does it scare you?', 'worry'),
    n('Un peu. Vous viendrez avec moi jusqu’à la porte ?', 'A little. Will you all come with me to the door?'),
    p('Tant que tu éclaires, on te suit partout.', 'As long as you give light, we’ll follow you anywhere.', 'joy'),
  ]),
  scene('ld9_manuscrit', ['Le manuscrit', 'The manuscript'], 'pw_k53_manuscrit', [17, 12], [
    n('Voilà le manuscrit. Il y a un rond de tasse sur la première page.', 'Here is the manuscript. There is a cup ring on the first page.'),
    m('Monsieur Corvin buvait beaucoup de thé.', 'Mr Corvin drank a lot of tea.', 'worry'),
    n('C’est ta tasse, Miette.', 'That is your cup, Miette.'),
    n('Et la dernière page a été arrachée. Qui est B. Corvin ?', 'And the last page has been torn out. Who is B. Corvin?'),
    wait(0.8),
    m('Acte un, scène deux : « Il pleut sur le port. »', 'Act one, scene two: “It is raining on the harbour.”', 'sad'),
    n('Tu dis ça quand tu ne veux pas répondre.', 'You say that when you do not want to answer.'),
    m('Demain. Je te raconterai demain.', 'Tomorrow. I’ll tell you tomorrow.', 'sad'),
  ], { prop: 'miette' }),
];

const TEN: StoryDef[] = [
  scene('ld10_ouverture', ['Le texte', 'The lines'], 'pw_l1_premier', [1, 11], [
    known(
      [null, 'La dernière page de la pièce a été arrachée. Et le manuscrit est écrit de la main de Miette.', 'The last page of the play has been torn out. And the manuscript is in Miette’s handwriting.'],
      [null, 'Elle a promis de tout me raconter ce soir.', 'She promised to tell me everything tonight.'],
    ),
    open(10, ['Les Renvois', 'The Footnotes'], 1.42),
    a('Bonsoir. Je…', 'Good evening. I…', 'sad'),
    n('Vous avez oublié votre texte ?', 'Did you forget your lines?'),
    a('Non. Je n’ai plus envie de le dire. Miette vous attend dans son trou, tout au bout.', 'No. I do not feel like saying them any more. Miette is waiting for you in her hole, at the far end.', 'sad'),
  ]),
  scene('ld10_lent', ['Les trois coups', 'The three knocks'], 'pw_l50_verso', [4, 12], [
    p('Tu as remarqué ? Les trois coups, au début de la soirée. Anselme tape de plus en plus lentement.', 'Have you noticed? The three knocks, at the start of the evening. Anselme knocks slower and slower.'),
    n('Il est fatigué ?', 'Is he tired?'),
    p('On se fatigue pas, ici. On vieillit même pas. C’est bizarre, non ?', 'Nobody gets tired in here. We don’t even get older. It’s odd, isn’t it?', 'worry'),
  ]),
  scene('ld10_echo', ['Dix pas', 'Ten steps'], 'pw_l9_echo', [3, 11], [
    f('Hier, j’ai fait une chose que je n’avais jamais osé faire. J’ai marché vers la porte verte. À pied, dans le noir.', 'Yesterday I did a thing I had never dared to do. I walked towards the green door. On foot, in the dark.'),
    n('Et alors ?', 'And?'),
    f('Au bout de dix pas, je n’avais plus ta lumière. Je me suis endormi debout.', 'After ten steps, I had lost your light. I fell asleep on my feet.', 'sad'),
    n('Vous n’avez plus peur ?', 'Are you not afraid any more?'),
    f('Si. Mais j’y suis allé quand même. C’est toi qui m’as appris ça.', 'I am. But I went all the same. You taught me that.', 'joy'),
  ]),
  scene('ld10_chat', ['Le chat', 'The cat'], 'pw_l55_corvin', [2, 17], [
    n('Il y a un chat, dans la marge. Il est immense. Il est fait d’encre.', 'There is a cat, in the margin. It is huge. It is made of ink.', 'worry'),
    m('C’est Corvin ! Ne bouge plus ! Je l’ai dessiné pour garder mon secret.', 'It’s Corvin! Don’t move! I drew him to guard my secret.', 'worry'),
    n('Corvin ? Comme l’auteur ?', 'Corvin? Like the author?'),
    m('… Il ne voit que ce qui bouge. S’il se laisse caresser, je te raconte tout.', '… He only sees what moves. If he lets you stroke him, I’ll tell you everything.'),
  ]),
  { id: 'duel_chat', title: ['Il ronronne', 'He is purring'], roomId: 'pw_l55_corvin', col: -1, row: -1, beats: [
    n('Il ronronne. Il m’a mis de l’encre partout.', 'He is purring. He got ink all over me.', 'joy'),
    m('Il n’a jamais ronronné pour personne. Même pas pour moi.', 'He has never purred for anybody. Not even for me.', 'sad'),
    m('Alors, d’accord. Viens dans mon trou. C’est l’heure.', 'All right, then. Come to my box. It’s time.'),
  ] },
  scene('ld10_aveu', ['Miette raconte', 'Miette’s story'], 'pw_l52_souffleuse', [17, 12], [
    m('Corvin, c’était mon chat.', 'Corvin was my cat.'),
    n('C’est ton chat qui a écrit la pièce ?', 'Your cat wrote the play?'),
    m('Non. C’est moi. Mais personne n’aurait joué la pièce d’une souffleuse. Alors j’ai signé avec le nom du chat.', 'No. I did. But nobody would have put on a play by a prompter. So I signed it with the cat’s name.', 'worry'),
    n('Pourquoi tu ne l’as jamais dit ?', 'Why did you never say so?'),
    m('À cause d’une phrase.', 'Because of one sentence.', 'sad'),
    picture('ombre_miette', 4.2),
    m('Au début, il y avait un filet sous la corde. Je l’ai rayé. Je trouvais ça plus beau, sans filet.', 'At first, there was a net under the rope. I crossed it out. I thought it was more beautiful without one.', 'sad'),
    m('Elle est tombée à cause de moi.', 'She fell because of me.', 'sad'),
    picture(null, 0.6),
    n('Falot dit que c’est à cause de lui. Pélagie aussi. Anselme aussi. Et maintenant, toi.', 'Falot says it was because of him. So does Pélagie. So does Anselme. And now, you.'),
    m('Ils ont dit ça ? On mange ensemble tous les soirs. On n’en a jamais parlé.', 'They said that? We eat together every evening. We never talked about it.', 'worry'),
    n('Et personne ne l’a vue tomber. Personne.', 'And nobody saw her fall. Nobody.'),
    m('… Non. C’est vrai. Personne.', '… No. That’s true. Nobody.', 'worry'),
  ], { prop: 'miette' }),
];

const ELEVEN: StoryDef[] = [
  scene('ld11_ouverture', ['La page qui manque', 'The missing page'], 'pw_m1_premiere', [1, 11], [
    known(
      ['ombre_miette', 'C’est Miette qui a écrit la pièce. Il y avait un filet sous la corde, et elle l’a rayé.', 'Miette wrote the play. There was a net under the rope, and she crossed it out.'],
      ['ombre_miette', 'Ils sont quatre à croire que c’est leur faute. Et pas un n’a vu Nova tomber.', 'All four of them think it was their fault. And not one of them saw Nova fall.'],
    ),
    open(11, ['Les Astérisques', 'The Asterisks'], 1.6),
    n('Bonsoir, Anselme. Je cherche la dernière page.', 'Good evening, Anselme. I am looking for the last page.'),
    a('Je sais. Je vous en prie, arrêtez-vous.', 'I know. Please, I beg you, stop.', 'worry'),
    n('Non.', 'No.'),
  ]),
  scene('ld11_repas', ['À table', 'At supper'], 'pw_m4_constellation', [3, 12], [
    p('On s’est tout dit, hier soir, à table. Tous les quatre. Chacun croyait que c’était sa faute.', 'We told each other everything last night, over supper. The four of us. Each of us thought it was their own fault.'),
    n('Et alors ?', 'And?'),
    p('Falot a pleuré dans la soupe. Et Anselme a enlevé ses gants.', 'Falot cried in his soup. And Anselme took off his gloves.', 'sad'),
    p('Et après, on est allés tous les quatre au bord de la scène. Et on a regardé en bas.', 'And afterwards, all four of us went to the edge of the stage. And we looked down.', 'worry'),
    n('Qu’est-ce qu’il y avait ?', 'What was there?', 'worry'),
    p('Rien. Des fauteuils. Pas une trace d’elle.', 'Nothing. Seats. Not a trace of her.', 'worry'),
  ]),
  scene('ld11_deux', ['Ils ont applaudi', 'They clapped'], 'pw_m9_cadran', [3, 11], [
    f('En bas, il n’y a rien. Et je me suis souvenu d’une chose. Ce soir-là, dans le noir, le public a applaudi.', 'Down there, there is nothing. And I remembered one thing. That night, in the dark, the audience clapped.', 'worry'),
    n('Applaudi ?', 'Clapped?'),
    f('Très fort. Et puis les gens sont rentrés chez eux, tout contents.', 'Very loudly. And then they all went home, quite happy.'),
    n('Si quelqu’un était tombé devant eux, ils auraient crié.', 'If somebody had fallen in front of them, they would have screamed.'),
    f('… Tu as raison. Alors, où est-elle passée ?', '… You are right. So where did she go?', 'worry'),
  ]),
  scene('ld11_barre', ['Arrêtez-vous', 'Stop'], 'pw_m51_barre', [3, 11], [
    a('Si vous lisez la fin, vous voudrez la jouer ! Et vous tomberez aussi !', 'If you read the ending, you will want to play it! And you will fall too!', 'worry'),
  ]),
  scene('ld11_rature', ['La scène rayée', 'The crossed-out scene'], 'pw_m52_rature', [2, 13], [
    n('Voilà la scène de la traversée. Vous avez tout rayé.', 'Here is the crossing scene. You have crossed it all out.'),
    a('Comme ça, plus personne ne montera là-haut.', 'That way, nobody will ever go up there again.', 'sad'),
    n('Posez ce stylo, Anselme.', 'Put down that pen, Anselme.'),
    a('Je n’y arrive pas !', 'I cannot!', 'worry'),
    { fx: 'shake', sec: 0.6 },
  ]),
  { id: 'duel_rature', title: ['Le stylo posé', 'The pen put down'], roomId: 'pw_m52_rature', col: -1, row: -1, beats: [
    n('« Tenez la corde. J’arrive jusqu’à vous. »', '“Hold the rope. I am coming to you.”'),
    a('C’est la dernière phrase de Nova. Elle n’a pas eu le temps de la dire.', 'That is Nova’s last line. She never had the time to say it.', 'sad'),
    a('Voilà. J’ai posé le stylo. … Vous allez traverser, n’est-ce pas ?', 'There. I have put down the pen. … You are going to cross, are you not?', 'worry'),
    n('Oui. Si vous tenez la corde.', 'Yes. If you hold the rope.'),
  ] },
  scene('ld11_derniere', ['La dernière page', 'The last page'], 'pw_m53_page', [17, 12], [
    m('Tiens. La dernière page. C’est moi qui l’avais arrachée. Elle était dans ma manche.', 'Here. The last page. I was the one who tore it out. It was up my sleeve.', 'sad'),
    picture('page', 6.2),
    n('« La lampe s’éteint. »', '“The lamp goes out.”'),
    m('Quand je l’ai écrite, c’était une fin heureuse. La porte s’ouvre, il fait jour, on n’a plus besoin de la lampe.', 'When I wrote it, it was a happy ending. The door opens, it is daylight, the lamp is not needed any more.'),
    m('Mais maintenant, la lampe, c’est toi. Alors je n’aime plus ma fin.', 'But now, the lamp is you. So I don’t like my ending any more.', 'sad'),
    picture(null, 0.7),
    n('Commençons par ouvrir la porte. Après, on verra.', 'Let us open the door first. Then we will see.'),
  ], { prop: 'miette' }),
];

const TWELVE: StoryDef[] = [
  scene('ld12_ouverture', ['On joue la fin', 'We play the ending'], 'pw_n1_crochet', [1, 11], [
    known(
      ['page', 'La fin de la pièce, la voilà : l’héroïne traverse, la porte s’ouvre, et la lampe s’éteint.', 'So this is how the play ends: the heroine crosses, the door opens, and the lamp goes out.'],
      ['page', 'Sous la corde, il n’y a aucune trace de Nova. Il reste à traverser.', 'Under the rope, there is no trace of Nova. All that is left is to cross.'],
    ),
    open(12, ['La Corde', 'The Rope'], 1.9, true),
    a('Bonsoir. Ce soir, on joue la dernière scène. Prenez ceci. C’est une corde.', 'Good evening. Tonight, we play the last scene. Take this. It is a rope.'),
    n('Vous avez dit le mot.', 'You said the word.'),
    f('Article 40 ! … Bon. Pour cette fois, ça va.', 'Article 40! … All right. Just this once.', 'worry'),
    a('Entraînez-vous à la lancer. Je vous attends au bord de la scène, avec les autres.', 'Practise throwing it. I will wait for you at the edge of the stage, with the others.'),
  ]),
  scene('ld12_robe', ['L’ourlet', 'The hem'], 'pw_n50_deux_bouts', [4, 12], [
    p('J’ai refait ton ourlet. Je l’ai mesuré trois fois. Celui-là, tu marcheras pas dessus.', 'I’ve redone your hem. I measured it three times. You won’t be stepping on this one.', 'joy'),
  ]),
  scene('ld12_filet', ['Avec un filet', 'With a net'], 'pw_n12_songe', [3, 11], [
    m('J’ai réécrit ma phrase. J’ai remis : « avec un filet ».', 'I’ve rewritten my sentence. I put it back: “with a net”.'),
    n('Il est où, ce filet ?', 'Where is this net?'),
    m('C’est nous. Si tu tombes, on te rattrape.', 'It’s us. If you fall, we’ll catch you.', 'joy'),
  ]),
  scene('ld12_baton', ['Qui frappe ?', 'Who is knocking?'], 'pw_n51_coulisse', [20, 12], [
    n('Anselme, au début de la soirée, vos trois coups étaient bizarres. On aurait dit une canne.', 'Anselme, at the start of the evening, your three knocks sounded odd. Like a cane.'),
    a('Mes trois coups ? Ce n’est pas moi. J’ai cassé mon bâton le soir de Nova.', 'My three knocks? That is not me. I broke my stick on Nova’s night.', 'worry'),
    p('Je croyais que c’était toi, Anselme !', 'I thought it was you, Anselme!', 'worry'),
    a('Et moi, je croyais que c’était Falot.', 'And I thought it was Falot.', 'worry'),
    f('Moi, je croyais que c’étaient les tuyaux.', 'I thought it was the pipes.', 'worry'),
    wait(0.6),
    ...knock(1.3, 1.3, 1.6),
    m('Ça vient de la porte verte !', 'It’s coming from the green door!', 'worry'),
    n('Il y a quelqu’un dehors. Depuis le début.', 'There is somebody outside. There has been since the beginning.'),
    a('Alors il faut y aller. Tout droit, au-dessus des fauteuils. Et cette fois, nous sommes tous là pour tenir.', 'Then you must go. Straight ahead, above the seats. And this time, we are all here to hold on.', 'joy'),
    picture('tous', 11),
    a('Tenez la corde !', 'Hold the rope!', 'joy'),
  ], { prop: 'anselme' }),
  shout('ld12_va', 'pw_n52_traversee', [3, 12], a('Allez !', 'Go!')),
  shout('ld12_milieu', 'pw_n52_traversee', [36, 11], f('On tient bon !', 'We are holding!')),
  shout('ld12_dela', 'pw_n52_traversee', [55, 11], m('La moitié !', 'Halfway!')),
  shout('ld12_elles', 'pw_n52_traversee', [86, 11], p('Tes costumes tirent aussi !', 'Your costumes are pulling too!')),
  shout('ld12_presque', 'pw_n52_traversee', [118, 11], a('Tu y es presque !', 'You are nearly there!')),
  scene('ld12_porte', ['La porte verte', 'The green door'], 'pw_n53_porte', [14, 12], [
    picture('porte', 1.6),
    ...knock(1.4, 1.4),
    n('Entrez !', 'Come in!'),
    picture('porte_ouverte', 2.6),
    lady('Oh ! Bonsoir. Quelqu’un a ouvert.', 'Oh! Good evening. Somebody opened.', 'joy'),
    n('C’est vous qui frappez les trois coups ?', 'Are you the one who knocks three times?'),
    lady('Oui. Je viens une fois par an, toujours le même soir. Je frappe en arrivant, et encore une fois avant mon train.', 'Yes. I come once a year, always on the same evening. I knock when I arrive, and once more before my train.'),
    n('On croyait que c’était le début du spectacle.', 'We thought it was the start of the show.'),
    wait(0.8),
    a('… Suzanne ?', '… Suzanne?', 'worry'),
    p('Nova ! Tu n’es pas tombée ?', 'Nova! You didn’t fall?', 'worry'),
    s('Non. Je ne suis pas tombée. J’ai sauté.', 'No. I did not fall. I jumped.', 'sad'),
    picture('ombre_vrai', 17),
    s('J’ai regardé en bas, et j’ai eu trop peur. J’ai sauté dans le grand rideau, sur le côté. Au même moment, tout s’est éteint.', 'I looked down, and I was too afraid. I jumped into the big curtain, at the side. At that very moment, everything went dark.', 'sad'),
    s('Le public a cru que c’était la fin de la pièce. Il a applaudi. Et moi, j’avais honte. Je suis partie par cette porte.', 'The audience thought it was the end of the play. They clapped. And I was ashamed. I left through this door.', 'sad'),
    picture('dame', 0.4),
    f('Alors, ce n’était pas ma cigarette ?', 'So it was not my cigarette?', 'worry'),
    s('Non, Falot.', 'No, Falot.', 'joy'),
    p('Ni ma robe ?', 'Nor my dress?', 'worry'),
    s('Elle était très belle, ta robe.', 'Your dress was beautiful.', 'joy'),
    m('Ni mon filet ?', 'Nor my net?', 'worry'),
    s('Même avec un filet, j’aurais eu peur, Miette.', 'Even with a net, I would have been afraid, Miette.', 'joy'),
    a('J’ai lâché la corde, Suzanne.', 'I let go of the rope, Suzanne.', 'sad'),
    s('Bien sûr. Il n’y avait plus personne dessus.', 'Of course you did. There was nobody on it any more.', 'joy'),
    wait(0.8),
    s('Je suis revenue le lendemain, pour m’excuser. Mais cette porte ne s’ouvre que de l’intérieur. J’ai frappé, et personne n’a ouvert.', 'I came back the next day, to apologise. But this door only opens from the inside. I knocked, and nobody opened.', 'sad'),
    s('J’ai cru que vous m’en vouliez. Pendant quarante ans.', 'I thought you were angry with me. For forty years.', 'sad'),
    n('Tenez. Je crois que c’est à vous.', 'Here. I think this is yours.'),
    s('Ma chaussure ! … Et toi, c’est ta lumière que je voyais sous la porte ? Tu dois être fatiguée.', 'My shoe! … And you, is it your light that I saw under the door? You must be tired.', 'joy'),
    n('On ne me l’avait jamais demandé.', 'Nobody ever asked me that.'),
    wait(0.6),
    a('La pièce est finie. Maintenant, c’est à toi de choisir.', 'The play is over. Now, it is for you to choose.'),
    a('À droite, la rue. Tu t’éteins, la soirée finit, et on sort tous.', 'On the right, the street. You go out, the evening ends, and we all leave.'),
    a('À gauche, la scène. Tu restes allumée, et on joue une dernière fois, pour Suzanne.', 'On the left, the stage. You stay lit, and we play one last time, for Suzanne.'),
    picture(null, 0.8),
  ]),
  scene('fin_eteint', ['La lampe s’éteint', 'The lamp goes out'], 'pw_n53_porte', [36, 12], [
    n('Vous êtes tous là ?', 'Are you all here?'),
    a('On est tous là.', 'We are all here.', 'sad'),
    picture('dame', 0.4),
    s('N’aie pas peur. Une lampe, ça se rallume.', 'Do not be afraid. A lamp can always be lit again.', 'joy'),
    n('Alors, bonne nuit.', 'Then, good night.'),
    { fx: 'flash', sec: 0.6 },
    picture('jour', 11.5),
    f('Il fait jour.', 'It is daylight.', 'joy'),
    p('Et ça, c’est pas de la peinture.', 'And this isn’t paint.', 'joy'),
    m('Il ne pleut plus.', 'It’s not raining any more.', 'joy'),
    a('Je crois que je prendrai un café.', 'I think I will have a coffee.', 'joy'),
    f('C’est ma tournée.', 'Drinks are on me.', 'joy'),
    wait(1.6),
  ], { prop: 'door', after: 'ld12_porte' }),
  scene('fin_reste', ['Une dernière fois', 'One last time'], 'pw_n53_porte', [4, 12], [
    n('Suzanne a fait tout ce chemin. Et elle n’a jamais vu la pièce.', 'Suzanne came all this way. And she has never seen the play.'),
    a('Rang A, place 1. Installez-vous, Suzanne.', 'Row A, seat 1. Do sit down, Suzanne.', 'joy'),
    a('Et cette fois, c’est moi qui frappe les trois coups.', 'And this time, I will do the three knocks.', 'joy'),
    picture('salle', 1.2),
    ...knock(0.7, 0.7, 1.2),
    a('Bonsoir ! Ce soir, Nova est dans la salle. C’est donc la doublure qui joue.', 'Good evening! Tonight, Nova is in the audience. So the understudy will play.', 'joy'),
    picture('rang_a', 6.4),
    { fx: 'applause', sec: 2.6 },
    s('Bravo !', 'Bravo!', 'joy'),
    a('Et maintenant, on éteint, et on va tous au café.', 'And now, lights out, and we are all going to the café.', 'joy'),
    wait(1.4),
  ], { after: 'ld12_porte' }),
  { id: 'fin_trieste', title: ['23 h 10', '11:10 p.m.'], roomId: 'pw_n53_porte', col: -1, row: -1, beats: [
    picture(null, 1),
    s('Tu es réveillée ? Bien. J’ai reçu une carte. Cette fois, elle n’est pas de moi.', 'Are you awake? Good. I have received a card. This time, it is not from me.'),
    s('Elle vient de Trieste, en Italie. « Notre théâtre est fermé depuis trente et un ans. Et il y a de la lumière sous la porte. »', 'It comes from Trieste, in Italy. “Our theatre has been closed for thirty-one years. And there is light under the door.”'),
    n('Comme chez nous.', 'Just like ours.'),
    s('Il y a un train à onze heures dix.', 'There is a train at ten past eleven.', 'joy'),
    picture('trieste', 9.5),
    ...knock(1.1, 1.1, 1.4),
    n('Cette fois, c’est nous qui frappons.', 'This time, we are the ones knocking.', 'joy'),
    wait(2),
  ] },
];

/** The scenes of each chapter. */
export const STORY: readonly StoryDef[][] = [ONE, TWO, THREE, FOUR, FIVE, SIX, SEVEN, EIGHT, NINE, TEN, ELEVEN, TWELVE];
