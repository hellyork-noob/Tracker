import { useEffect, type RefObject } from 'react';

const surfaces = [
  '.panel', '.metric', '.v22-panel', '.v22-subject-card', '.v22-chart-card',
  '.aa-pl-card', '.aa-pl-menu', '.aa-pl-detail-heading', '.aa-pl-video-row', '.aa-md-subject',
  '.p4-dialog', '.aa-md-modal', '.study-task', '.study-session', '.study-reminder',
  '.glass-nav', 'aside.sidebar', '.study-floating-timer', '.glass-preview-sidebar', '.glass-preview-card',
].join(', ');
const controls = 'button:enabled, a[href], summary, .glass-preview-tab, .v21-application-check';
const hoverPreference = '(any-hover: hover) and (prefers-reduced-motion: no-preference) and (prefers-reduced-transparency: no-preference)';

export function useLiquidGlassHover(rootRef: RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    const preference = window.matchMedia(hoverPreference);
    let active: HTMLElement[] = [];
    let pending: PointerEvent | undefined;
    let frame = 0;

    function removeHighlight(element: HTMLElement) {
      delete element.dataset.liquidHover;
      delete element.dataset.liquidPosition;
      element.style.removeProperty('--liquid-x');
      element.style.removeProperty('--liquid-y');
    }

    function clear() {
      cancelAnimationFrame(frame);
      frame = 0;
      pending = undefined;
      active.forEach(removeHighlight);
      active = [];
    }

    function update() {
      frame = 0;
      const event = pending;
      pending = undefined;
      if (!event || !(event.target instanceof Element)) return;
      const surface = event.target.closest<HTMLElement>(surfaces);
      const control = event.target.closest<HTMLElement>(controls);
      const targets = [surface, control].filter((target): target is HTMLElement => !!target && !!root?.contains(target));
      // Measure before writing styles, and only update the surfaces under the pointer.
      const highlights = targets.map(element => ({
        element,
        bounds: element.getBoundingClientRect(),
        needsPosition: !active.includes(element) && getComputedStyle(element).position === 'static',
      }));
      active.filter(element => !targets.includes(element)).forEach(removeHighlight);
      for (const { element, bounds, needsPosition } of highlights) {
        if (needsPosition) element.dataset.liquidPosition = '';
        element.dataset.liquidHover = element === control ? 'control' : 'surface';
        element.style.setProperty('--liquid-x', `${event.clientX - bounds.left}px`);
        element.style.setProperty('--liquid-y', `${event.clientY - bounds.top}px`);
      }
      active = targets;
    }

    function move(event: PointerEvent) {
      if (!preference.matches || event.pointerType === 'touch') return;
      pending = event;
      if (!frame) frame = requestAnimationFrame(update);
    }

    root.addEventListener('pointermove', move, { passive: true });
    root.addEventListener('pointerleave', clear);
    root.addEventListener('pointercancel', clear);
    window.addEventListener('scroll', clear, { capture: true, passive: true });
    preference.addEventListener('change', clear);
    return () => {
      clear();
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', clear);
      root.removeEventListener('pointercancel', clear);
      window.removeEventListener('scroll', clear, true);
      preference.removeEventListener('change', clear);
    };
  }, [enabled, rootRef]);
}
