import React, { useEffect, useRef, useState } from 'react';

/** The room's hint, written on the picture for a few seconds; it comes back when one falls there again and again. */
export const RoomHint: React.FC<{ room: string; hint: string; deaths: number; look: string }> = ({ room, hint, deaths, look }) => {
  const [shown, setShown] = useState(false);
  const from = useRef(deaths);
  useEffect(() => {
    from.current = deaths;
    setShown(Boolean(hint));
    const id = window.setTimeout(() => setShown(false), 7500);
    return () => window.clearTimeout(id);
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
