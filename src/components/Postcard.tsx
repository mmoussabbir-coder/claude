import React, { useEffect } from 'react';
import { CARDS } from '../game/doublure/cards';
import { getLang } from '../game/i18n';

/** A card from S., just picked up: it stays long enough to be read, and stops nothing. */
export const Postcard: React.FC<{ chapter: number; onGone: () => void }> = ({ chapter, onGone }) => {
  const text = CARDS[chapter - 1]?.[getLang() === 'en' ? 1 : 0];
  useEffect(() => {
    const id = window.setTimeout(onGone, 9500);
    return () => window.clearTimeout(id);
  }, [chapter, onGone]);
  if (!text) return null;
  return (
    <figure className="postcard" aria-live="polite" data-testid="postcard">
      <span className="postcard-stamp">{chapter}/12</span>
      <p>{text}</p>
      <figcaption>S.</figcaption>
    </figure>
  );
};
