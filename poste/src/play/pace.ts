// Keeps the picture fluid: when the machine can't follow the screen, the picture gets a little less fine, never slower.
export function createPace(set: (scale: number) => void, first = 1) {
  let scale = first, n = 0, sum = 0, best = 1, calm = 0, wait = 1.5, tried = 0;
  const steps = [1, 0.87, 0.75, 0.65, 0.56, 0.48];
  let at = Math.max(0, steps.findIndex((s) => s <= first));
  return {
    fps: 0,
    get scale() { return scale; },
    frame(dt: number): void {
      if (dt <= 0 || dt > 0.25) { n = 0; sum = 0; return; }
      if (wait > 0) { wait -= dt; return; }
      n++; sum += dt;
      if (sum < 0.5) return;
      const avg = sum / n; n = 0; sum = 0; this.fps = 1 / avg;
      best = Math.min(best, avg);
      // the pace of the screen: 60, 90, 120, 144... whatever was reached once, but never ask for less than 60
      const goal = Math.min(best, 1 / 58);
      if (avg > goal * 1.18 && at < steps.length - 1 && avg > 1 / 118) { calm = 0; at++; scale = steps[at]; tried = 25; wait = 0.6; set(scale); }
      else if (avg < goal * 1.05) { calm += 0.5; if (calm > tried && at > 0 && tried < 100) { at--; scale = steps[at]; calm = 0; tried *= 4; wait = 0.6; set(scale); } }
    },
  };
}
