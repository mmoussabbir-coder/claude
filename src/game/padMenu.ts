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

function centre(el: HTMLElement): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** The nearest candidate in that direction, favouring ones straight ahead over ones off to the side. */
export function pickInDirection<T>(from: { x: number; y: number }, dir: Dir, items: ReadonlyArray<{ item: T; x: number; y: number }>): T | null {
  let best: T | null = null;
  let bestScore = Infinity;
  for (const it of items) {
    const dx = it.x - from.x;
    const dy = it.y - from.y;
    const along = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    const across = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    if (along <= 4) continue;
    const score = along + across * 2.2;
    if (score < bestScore) {
      bestScore = score;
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
        const from = centre(this.focused);
        const items = candidates.filter((c) => c !== this.focused).map((c) => ({ item: c, ...centre(c) }));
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
      candidates.find((c) => c === document.activeElement) ??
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
