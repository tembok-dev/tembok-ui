import { useLayoutEffect } from 'react';

let locks = 0;
let restore: (() => void) | undefined;

/** Keep the background stationary while any overlay owns the scroll lock. */
export function useBodyScrollLock(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    if (locks === 0) {
      const root = document.documentElement;
      const body = document.body;
      const overflow = body.style.overflow;
      const padding = body.style.paddingInlineEnd;
      const gutter = root.style.getPropertyValue('scrollbar-gutter');
      const gutterPriority = root.style.getPropertyPriority('scrollbar-gutter');
      const initialWidth = root.clientWidth;
      const initialBodyWidth = body.getBoundingClientRect().width;
      const hasScrollbar = initialWidth > 0 && window.innerWidth > initialWidth;
      const computedPadding = parseFloat(getComputedStyle(body).paddingInlineEnd) || 0;

      // Stable gutter also preserves fixed-position overlay geometry on modern browsers.
      if (hasScrollbar && typeof CSS !== 'undefined' && CSS.supports('scrollbar-gutter', 'stable')) {
        if (!getComputedStyle(root).getPropertyValue('scrollbar-gutter').includes('stable')) {
          root.style.setProperty('scrollbar-gutter', 'stable');
        }
      }
      body.style.overflow = 'hidden';
      // Fallback for browsers without stable gutters; compensate only actual lost width.
      const lostWidth = hasScrollbar ? Math.max(0, body.getBoundingClientRect().width - initialBodyWidth) : 0;
      if (lostWidth) body.style.paddingInlineEnd = `${computedPadding + lostWidth}px`;

      restore = () => {
        body.style.overflow = overflow;
        body.style.paddingInlineEnd = padding;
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
