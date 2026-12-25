// What she touches once: the braziers she comes back to, the drops of colour, the bottles that remember.
import { near, num, put, register } from '../kinds.ts';
import { T } from '../tuning.ts';

/** { kind: 'brazier', x, y } — lights when she touches it; she comes back here. The last one touched counts. */
register('brazier', (t, spec, w, index) => {
  put(t, spec);
  t.on = spec.lit === true;
  return {
    after() {
      if (!w.me.alive || w.p.brazier === index || !near(w, t.x, t.y, 0.55)) return;
      w.p.brazier = index;
      w.spawnX = t.x; w.spawnY = Math.floor(t.y) + 1 - T.coldHh;
      if (!t.on) { t.on = true; t.since = 0; }
      w.emit('brazier', t.x, t.y, 1, undefined, t.id);
    },
  };
});

/** { kind: 'gather', x, y, color: 0xRRGGBB } — `on` once she has it. */
register('gather', (t, spec, w) => {
  put(t, spec);
  t.data.color = num(spec.color, 0xffa040);
  return {
    wanted: 0.75, wants: () => !t.on,
    after() {
      if (t.on || !w.me.alive || !near(w, t.x, t.y, 0.45)) return;
      t.on = true; t.since = 0;
      w.me.tints.push(t.data.color as number);
      w.emit('gather', t.x, t.y, 1, undefined, t.id);
    },
  };
});

/** { kind: 'breath', x, y, line: 'id of the words' } — a worker's bottle. `on` once heard. */
register('breath', (t, spec, w) => {
  put(t, spec);
  if (typeof spec.line === 'string') t.data.line = spec.line;
  return {
    after() {
      if (t.on || !w.me.alive || !near(w, t.x, t.y, 0.6)) return;
      t.on = true; t.since = 0;
      w.emit('breath', t.x, t.y, 1, undefined, t.id);
    },
  };
});
