import { useLayoutEffect } from 'react';

let locks = 0;
let restore: (() => void) | undefined;

/** Lock scrolling without shifting the background or clipping fixed overlays. */
export function useBodyScrollLock(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    if (locks === 0) {
      const root = document.documentElement;
      const body = document.body;
      const overflow = body.style.overflow;
      const paddingEnd = body.style.paddingInlineEnd;
      const paddingStart = body.style.paddingInlineStart;
      const gutter = root.style.getPropertyValue('scrollbar-gutter');
      const gutterPriority = root.style.getPropertyPriority('scrollbar-gutter');
      const initial = body.getBoundingClientRect();
      const computed = getComputedStyle(body);
      const rtl = computed.direction === 'rtl';
      const computedEnd = parseFloat(computed.paddingInlineEnd) || 0;
      const computedStart = parseFloat(computed.paddingInlineStart) || 0;

      // A root stable gutter also reserves space outside fixed-position
      // backdrops and sidebars. Disable it during the lock, then compensate
      // the background only, leaving the full viewport available to portals.
      root.style.setProperty('scrollbar-gutter', 'auto');
      body.style.overflow = 'hidden';
      const locked = body.getBoundingClientRect();
      const left = Math.max(0, initial.left - locked.left);
      const right = Math.max(0, locked.right - initial.right);
      const start = rtl ? right : left;
      const end = rtl ? left : right;
      if (start) body.style.paddingInlineStart = `${computedStart + start}px`;
      if (end) body.style.paddingInlineEnd = `${computedEnd + end}px`;

      restore = () => {
        body.style.overflow = overflow;
        body.style.paddingInlineEnd = paddingEnd;
        body.style.paddingInlineStart = paddingStart;
        if (gutter) root.style.setProperty('scrollbar-gutter', gutter, gutterPriority);
        else root.style.removeProperty('scrollbar-gutter');
      };
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) {
        restore?.();
        restore = undefined;
      }
    };
  }, [active]);
}
