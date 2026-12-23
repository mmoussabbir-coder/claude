import React, { useEffect, useRef, useState } from 'react';

/** The room's hint, written on the picture for a few seconds; it comes back when one falls there again and again. */
export const RoomHint: React.FC<{ room: string; hint: string; deaths: number; look: string }> = ({ room, hint, deaths, look }) => {
  const [shown, setShown] = useState(false);
  const from = useRef(deaths);
  const last = useRef('');
  useEffect(() => {
    from.current = deaths;
    // A new chapter has its poster first.
    const chapter = room.split(' — ')[0];
    const late = look === 'affiche' && chapter !== last.current ? 3400 : 0;
    last.current = chapter;
    setShown(Boolean(hint) && !late);
    const on = window.setTimeout(() => setShown(Boolean(hint)), late);
    const off = window.setTimeout(() => setShown(false), late + 7500);
    return () => {
      window.clearTimeout(on);
      window.clearTimeout(off);
    };
    // A new room only: falling must not start it again each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, hint]);
  const fell = deaths - from.current;
  const again = fell > 0 && fell % 5 === 0;
  useEffect(() => {
    if (!again || !hint) return;
    setShown(true);
    const id = window.setTimeout(() => setShown(false), 6000);
    return () => window.clearTimeout(id);
  }, [again, deaths, hint]);
  if (!hint) return null;
  return <p className="room-hint" data-look={look} data-on={shown}>{hint}</p>;
};
