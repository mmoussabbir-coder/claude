// The cards slipped under the door, one a year. One is hidden in each performance; with all twelve, the story goes on.

export const CARDS: ReadonlyArray<readonly [string, string]> = [
  ['Il pleuvait, j’ai cru entendre de la musique. J’ai dû rêver. Bonne représentation.', 'It was raining, I thought I heard music. I must have dreamt it. Have a good show.'],
  ['J’apprends à nager à des gens qui ont peur de l’eau. C’est un bon métier. On ne pousse personne.', 'I teach people who are afraid of water to swim. It is a good trade. Nobody gets pushed.'],
  ['Le facteur dit que le théâtre est fermé. Je lui ai dit que non, il y a de la lumière sous la porte.', 'The postman says the theatre is closed. I told him no, there is light under the door.'],
  ['Cette année j’ai failli ne pas venir. Et puis j’étais déjà dans le train.', 'This year I nearly did not come. And then I was already on the train.'],
  ['Ma fille m’a demandé ce que je faisais avant. J’ai dit : de l’équilibre.', 'My daughter asked what I used to do. I said: balance.'],
  ['On a repeint la gare. Votre porte est toujours verte.', 'They have painted the station. Your door is still green.'],
  ['Je frappe moins fort, c’est l’épaule. Ne croyez pas que je me lasse.', 'I knock less loudly, it is my shoulder. Do not think I am tiring of it.'],
  ['Un monsieur m’a dit de laisser tomber. Je lui ai répondu que justement.', 'A gentleman told me to let it drop. I told him that was exactly the point.'],
  ['J’ai retrouvé une chaussure. L’autre doit être chez vous.', 'I found a shoe. You must have the other one.'],
  ['Je ne sais pas ce que je dirai si on ouvre. J’ai préparé trois phrases, elles sont toutes mauvaises.', 'I do not know what I will say if somebody opens. I have prepared three sentences, all of them bad.'],
  ['Le médecin veut que je prenne une canne. Au moins, ça fait un bon bruit sur une porte.', 'The doctor wants me to use a cane. At least it makes a good noise on a door.'],
  ['C’est la quarantième. Après, j’arrête, je me le suis promis. Je me le promets tous les ans.', 'This is the fortieth. After that I stop, I promised myself. I promise it every year.'],
];

/** The scenes that end the game (or the demo) once they have been played. */
export const LAST_SCENES: ReadonlySet<string> = new Set(['fin_eteint', 'fin_reste', 'fin_trieste']);
export const DEMO_LAST_SCENE = 'ld4_rue';
