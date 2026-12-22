// The dialogue of a cutscene, drawn in the style being worn: see components/styles.

import React from 'react';
import type { CutsceneMood, CutsceneSpeakerId } from '../../game/types';
import { useStyle } from '../styles/look';
import * as affiche from '../styles/affiche/Dialogue';
import * as encre from '../styles/encre/Dialogue';
import * as neon from '../styles/neon/Dialogue';
import * as theatre from '../styles/theatre/Dialogue';

export { isWordless, scrambleTail } from './text';

interface LineProps {
  step: { speaker: CutsceneSpeakerId; name: string; text: string; mood?: CutsceneMood };
  typedLen: number;
}
const VOICES = { affiche, encre, neon, theatre };

/** The box at the bottom of the screen. */
export const DialogueBox: React.FC<LineProps> = (props) => {
  const { DialogueBox: Box } = VOICES[useStyle()];
  return <Box {...props} />;
};

/** The bubble above a speaker in the scene; the overlay moves it every frame. */
export const SpeechBubble = React.forwardRef<HTMLDivElement, LineProps>((props, ref) => {
  const { SpeechBubble: Bubble } = VOICES[useStyle()];
  return <Bubble ref={ref} {...props} />;
});
SpeechBubble.displayName = 'SpeechBubble';
