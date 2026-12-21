import { audioEngine } from './audio';

/**
 * Installs lightweight delegated button feedback across the whole game:
 * - Soft hover blip when moving onto a new button
 * - Crisp tactile click sound + expanding radial mint ring at pointer position
 * Respects prefers-reduced-motion and skips disabled controls, canvases, and range sliders.
 */
export function installGlobalButtonEffects(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};

  const reducedMotion = () =>
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let lastHovered: Element | null = null;
  let hoverTimer: number | null = null;
  let lastHoverSoundAt = 0;
  const HOVER_DWELL_MS = 90;
  const HOVER_MIN_GAP_MS = 260;

  const cancelPendingHover = () => {
    if (hoverTimer !== null) {
      window.clearTimeout(hoverTimer);
      hoverTimer = null;
    }
  };

  const findActiveButton = (target: EventTarget | null): HTMLElement | null => {
    if (!(target instanceof Element)) return null;
    const btn = target.closest('button, [role="button"]');
    if (!btn || !(btn instanceof HTMLElement)) return null;
    if (btn instanceof HTMLButtonElement && btn.disabled) return null;
    if (btn.getAttribute('aria-disabled') === 'true') return null;
    return btn;
  };

  const spawnRipple = (x: number, y: number, primary: boolean) => {
    if (reducedMotion()) return;
    if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) return;
    const ring = document.createElement('span');
    ring.className = 'gp-ripple-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    if (!primary) {
      ring.style.borderColor = 'rgba(138, 255, 200, 0.5)';
      ring.style.width = '34px';
      ring.style.height = '34px';
    }
    document.body.appendChild(ring);
    window.setTimeout(() => {
      ring.remove();
    }, 380);
  };

  const onPointerOver = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const btn = findActiveButton(e.target);
    if (!btn) {
      lastHovered = null;
      cancelPendingHover();
      return;
    }
    if (btn === lastHovered) return;
    lastHovered = btn;
    cancelPendingHover();
    hoverTimer = window.setTimeout(() => {
      hoverTimer = null;
      if (lastHovered !== btn || !btn.isConnected) return;
      const now = performance.now();
      if (now - lastHoverSoundAt < HOVER_MIN_GAP_MS) return;
      lastHoverSoundAt = now;
      audioEngine.uiHover();
    }, HOVER_DWELL_MS);
  };

  const onPointerDown = (e: PointerEvent) => {
    cancelPendingHover();
    const btn = findActiveButton(e.target);
    if (!btn) return;
    audioEngine.init();
    const isPrimary =
      btn.dataset.start === 'true' ||
      btn.classList.contains('gp-btn-glow') ||
      btn.className.includes('bg-[#8affc8]');
    audioEngine.uiClick(isPrimary);
    spawnRipple(e.clientX, e.clientY, isPrimary);
  };

  const onPointerLeave = () => {
    lastHovered = null;
    cancelPendingHover();
  };

  document.addEventListener('pointerover', onPointerOver, { passive: true });
  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave, { passive: true });

  return () => {
    cancelPendingHover();
    document.removeEventListener('pointerover', onPointerOver);
    document.removeEventListener('pointerdown', onPointerDown);
    document.removeEventListener('pointerleave', onPointerLeave);
  };
}
