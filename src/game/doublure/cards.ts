// The cards slipped under the door, one a year. One is hidden in each performance; with all twelve, the story goes on.

export const CARDS: ReadonlyArray<readonly [string, string]> = [
  ['Il pleuvait. J’ai cru entendre de la musique derrière votre porte. J’ai dû rêver. S.', 'It was raining. I thought I heard music behind your door. I must have dreamt it. S.'],
  ['J’ai un nouveau métier. J’apprends à nager à des gens qui ont peur de l’eau. Je ne pousse jamais personne. S.', 'I have a new job. I teach people who are afraid of water to swim. I never push anybody. S.'],
  ['Le facteur dit que le théâtre est fermé. Moi, je vois de la lumière sous la porte. S.', 'The postman says the theatre is closed. But I can see light under the door. S.'],
  ['J’ai failli ne pas venir, cette année. Et puis je me suis retrouvée dans le train. S.', 'I nearly did not come this year. And then I found myself on the train. S.'],
  ['Ma fille m’a demandé quel était mon métier, avant. J’ai répondu : je marchais sur une corde. S.', 'My daughter asked what I used to do. I said: I used to walk on a rope. S.'],
  ['Ils ont repeint toute la gare. Votre porte, elle, est toujours verte. S.', 'They have repainted the whole station. Your door is still green. S.'],
  ['Je frappe moins fort, parce que j’ai mal à l’épaule. Mais je frappe toujours trois fois. S.', 'I knock less loudly, because my shoulder hurts. But I still knock three times. S.'],
  ['On me dit d’arrêter de venir. Que personne n’ouvrira jamais. On verra bien. S.', 'People tell me to stop coming. They say nobody will ever open. We shall see. S.'],
  ['En rangeant, j’ai retrouvé une chaussure rouge. Une seule. L’autre doit être chez vous. S.', 'While tidying up, I found a red shoe. Only one. You must have the other. S.'],
  ['Je ne sais pas ce que je dirai, si quelqu’un ouvre. Pardon, sans doute. S.', 'I do not know what I will say if somebody opens. Sorry, I suppose. S.'],
  ['J’ai une canne, maintenant. Au moins, elle fait du bruit sur une porte. S.', 'I have a cane now. At least it makes a good noise on a door. S.'],
  ['C’est la quarantième fois que je viens. J’ai soixante-trois ans. Ouvrez-moi, s’il vous plaît. S.', 'This is the fortieth time I have come. I am sixty-three. Please open the door. S.'],
];

/** The scenes that end the game (or the demo) once they have been played. */
export const LAST_SCENES: ReadonlySet<string> = new Set(['fin_eteint', 'fin_reste', 'fin_trieste']);
export const DEMO_LAST_SCENE = 'ld4_rue';
