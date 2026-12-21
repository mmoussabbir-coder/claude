// Menus with a controller: the D-pad or stick moves a highlight between the buttons on screen, the
// bottom face button presses the highlighted one, the right face button goes back (as Escape does).
// Works on whatever the DOM shows: the open dialog if there is one, else the whole screen.

export interface PadMenuInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  confirm: boolean;
  back: boolean;
}

type Dir = 'up' | 'down' | 'left' | 'right';

const FOCUS_CLASS = 'gp-pad-focus';
const FIRST_REPEAT_MS = 380;
const REPEAT_MS = 120;
const SELECTOR = 'button:not([disabled]), [role="button"]:not([aria-disabled="true"]), input[type="range"], a[href]';

function isShown(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  if (r.bottom < 0 || r.right < 0 || r.top > window.innerHeight || r.left > window.innerWidth) return false;
  const st = window.getComputedStyle(el);
  return st.visibility !== 'hidden' && st.pointerEvents !== 'none' && Number(st.opacity) > 0.05;
}

/** The open dialog (topmost in the DOM), else the page. */
function scopeElement(): ParentNode {
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter(isShown);
  return dialogs.length > 0 ? dialogs[dialogs.length - 1] : document;
}

export interface NavPoint {
  x: number;
  y: number;
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
}

function rectOf(el: HTMLElement): Required<NavPoint> {
  const r = el.getBoundingClientRect();
  return {
    x: r.left + r.width / 2,
    y: r.top + r.height / 2,
    left: r.left,
    right: r.right,
    top: r.top,
    bottom: r.bottom,
  };
}

function intervalGap(a0: number, a1: number, b0: number, b1: number): number {
  if (a1 < b0) return b0 - a1;
  if (b1 < a0) return a0 - b1;
  return 0;
}

/**
 * The nearest candidate in that direction.
 * When bounding rects are supplied (live DOM), strictly prefers candidates whose perpendicular
 * projection overlaps the current element (so a full-width button like RESUME above RESTART
 * is never skipped when pressing Up, and pressing Right from RESTART always picks EDITOR on
 * the same row rather than jumping diagonally up to RESUME).
 */
export function pickInDirection<T>(
  from: NavPoint,
  dir: Dir,
  items: ReadonlyArray<{ item: T } & NavPoint>
): T | null {
  const hasFromRect =
    from.left !== undefined && from.right !== undefined && from.top !== undefined && from.bottom !== undefined;
  const horizontal = dir === 'left' || dir === 'right';

  let best: T | null = null;
  let bestTier = Infinity;
  let bestPrimary = Infinity;
  let bestSecondary = Infinity;

  for (const it of items) {
    const dx = it.x - from.x;
    const dy = it.y - from.y;
    const centerAlong = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    const centerAcross = horizontal ? Math.abs(dy) : Math.abs(dx);

    const hasItRect =
      it.left !== undefined && it.right !== undefined && it.top !== undefined && it.bottom !== undefined;

    if (hasFromRect && hasItRect) {
      const fL = from.left!;
      const fR = from.right!;
      const fT = from.top!;
      const fB = from.bottom!;
      const iL = it.left!;
      const iR = it.right!;
      const iT = it.top!;
      const iB = it.bottom!;

      // Signed gap along the navigation axis (positive = clearly in front of the current edge).
      const edgeAlong =
        dir === 'left' ? fL - iR : dir === 'right' ? iL - fR : dir === 'up' ? fT - iB : iT - fB;
      // Perpendicular distance between the two intervals (0 when they overlap on the cross axis).
      const edgeAcross = horizontal ? intervalGap(fT, fB, iT, iB) : intervalGap(fL, fR, iL, iR);

      // Must actually lie in the requested direction (ignore same-row/col overlapping neighbors behind us).
      if (centerAlong <= 4) continue;
      const inFront = edgeAlong >= -8;
      // If a button's facing edge isn't past ours AND it doesn't overlap on the cross axis,
      // it is strictly diagonal (e.g. full-width RESUME when pressing Right from RESTART).
      if (!inFront && edgeAcross > 0) continue;

      // Tier 0: directly aligned (cross-axis overlap AND edge clearly in front)
      // Tier 1: slightly overlapping / offset edge on cross axis
      // Tier 2: diagonal fallback when nothing is straight ahead
      const tier = edgeAcross === 0 && inFront ? 0 : inFront ? 1 : 2;
      const alongDist = Math.max(0, edgeAlong);
      const primary = tier === 0 ? alongDist : alongDist + edgeAcross * 4.5;
      const secondary = tier === 0 ? centerAcross : edgeAcross + centerAcross * 0.25;

      const better =
        tier < bestTier ||
        (tier === bestTier && primary < bestPrimary - 0.5) ||
        (tier === bestTier && Math.abs(primary - bestPrimary) <= 0.5 && secondary < bestSecondary);
      if (better) {
        bestTier = tier;
        bestPrimary = primary;
        bestSecondary = secondary;
        best = it.item;
      }
      continue;
    }

    if (centerAlong <= 4) continue;
    const score = centerAlong + centerAcross * 2.2;
    if (score < bestPrimary) {
      bestTier = 0;
      bestPrimary = score;
      bestSecondary = centerAcross;
      best = it.item;
    }
  }
  return best;
}

export class PadMenuNavigator {
  private focused: HTMLElement | null = null;
  private heldDir: Dir | null = null;
  private nextRepeatAt = 0;

  /** Call every frame while a menu is up. `now` in ms. */
  update(input: PadMenuInput, now: number): void {
    if (document.querySelector('[data-pad-capture="true"]')) return;
    const dir: Dir | null = input.up ? 'up' : input.down ? 'down' : input.left ? 'left' : input.right ? 'right' : null;
    const candidates = Array.from(scopeElement().querySelectorAll<HTMLElement>(SELECTOR)).filter(isShown);
    if (this.focused && (!this.focused.isConnected || !candidates.includes(this.focused))) this.setFocus(null);

    let step: Dir | null = null;
    if (dir !== this.heldDir) {
      this.heldDir = dir;
      if (dir) {
        step = dir;
        this.nextRepeatAt = now + FIRST_REPEAT_MS;
      }
    } else if (dir && now >= this.nextRepeatAt) {
      step = dir;
      this.nextRepeatAt = now + REPEAT_MS;
    }

    if (step) {
      if (!this.focused) {
        this.setFocus(this.defaultTarget(candidates));
      } else if (this.focused instanceof HTMLInputElement && this.focused.type === 'range' && (step === 'left' || step === 'right')) {
        this.nudgeRange(this.focused, step === 'right' ? 1 : -1);
      } else {
        const from = rectOf(this.focused);
        const items = candidates.filter((c) => c !== this.focused).map((c) => ({ item: c, ...rectOf(c) }));
        const next = pickInDirection(from, step, items);
        if (next) this.setFocus(next);
      }
    }

    if (input.confirm) {
      const target = this.focused ?? this.defaultTarget(candidates);
      if (target && !(target instanceof HTMLInputElement)) {
        this.setFocus(target);
        target.click();
      } else if (target) {
        this.setFocus(target);
      }
    }
    if (input.back) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
    }
  }

  /** Drops the highlight (back to play, or the mouse took over). */
  reset(): void {
    this.setFocus(null);
    this.heldDir = null;
  }

  private defaultTarget(candidates: HTMLElement[]): HTMLElement | null {
    return (
      candidates.find((c) => c.dataset.start === 'true') ??
      candidates.find((c) => c === document.activeElement && c.dataset.padSkipDefault !== 'true') ??
      candidates.find((c) => c.dataset.padSkipDefault !== 'true') ??
      candidates[0] ??
      null
    );
  }

  private setFocus(el: HTMLElement | null): void {
    if (this.focused === el) return;
    this.focused?.classList.remove(FOCUS_CLASS);
    this.focused = el;
    if (el) {
      el.classList.add(FOCUS_CLASS);
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  private nudgeRange(el: HTMLInputElement, sign: number): void {
    const min = Number(el.min || 0);
    const max = Number(el.max || 100);
    const stepSize = Math.max(Number(el.step) || 1, (max - min) / 20);
    const v = Math.min(max, Math.max(min, Number(el.value) + sign * stepSize));
    // React tracks the value through the native setter: set it there, then announce the change.
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
