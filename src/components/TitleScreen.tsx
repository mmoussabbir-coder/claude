import React from 'react';
import { PosterTitle } from './styles/affiche/Title';
import { InkTitle } from './styles/encre/Title';
import { StageTitle } from './styles/theatre/Title';
import { useStyle } from './styles/look';
import type { TitleScreenProps } from './styles/types';

/** The title wears the style of the part of the story the player has reached. */
export const TitleScreen: React.FC<TitleScreenProps> = (props) => {
  const style = useStyle();
  const Title = style === 'affiche' ? PosterTitle : style === 'encre' ? InkTitle : StageTitle;
  return <Title {...props} />;
};
