import { useEffect, RefObject } from 'react';

export type Side = 'auto' | 'down' | 'up' | 'left' | 'right';
export type Align = 'start' | 'center' | 'end';
export type VirtualAnchor = { x: number; y: number; width?: number; height?: number };

interface PositionConfig<T extends Element = HTMLElement, P extends HTMLElement = HTMLElement, A extends HTMLElement = HTMLElement> {
  triggerRef: RefObject<T>;
  anchorRect?: VirtualAnchor | DOMRect | null;
  anchorElement?: Element | null;
  panelRef: RefObject<P>;
  arrowRef?: RefObject<A>;
  side?: Side;
  align?: Align;
  offset?: number;
  edgePad?: number;
  isOpen: boolean;
}

/** Position a portaled surface against the visible viewport.
 * Explicit sides are preferences: flip when the opposite side fits better.
 */
export function usePosition<T extends Element = HTMLElement, P extends HTMLElement = HTMLElement, A extends HTMLElement = HTMLElement>({
  triggerRef, anchorRect, anchorElement, panelRef, arrowRef, side = 'auto', align = 'center',
  offset = 10, edgePad = 16, isOpen,
}: PositionConfig<T, P, A>) {
  useEffect(() => {
    if (!isOpen) return;

    const position = () => {
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      const arrow = arrowRef?.current;
      if (!panel) return;
      if (!anchorRect && !anchorElement && !trigger) return;
      const rect = anchorRect ?? anchorElement?.getBoundingClientRect() ?? trigger!.getBoundingClientRect();
      const tr = { left: rect.x, top: rect.y, width: rect.width ?? 0, height: rect.height ?? 0,
        right: rect.x + (rect.width ?? 0), bottom: rect.y + (rect.height ?? 0) };
      const viewport = window.visualViewport;
      const vx = viewport?.offsetLeft ?? 0;
      const vy = viewport?.offsetTop ?? 0;
      const vw = viewport?.width ?? window.innerWidth;
      const vh = viewport?.height ?? window.innerHeight;
      const right = vx + vw;
      const bottom = vy + vh;
      // Only the inner viewport scrolls. Recalculate its available height when
      // viewport/anchor geometry changes, never by toggling panel overflow.
      const scrollViewport = panel.querySelector<HTMLElement>('.tmbk-popover-scroll');
      panel.style.removeProperty('--tmbk-popover-content-maxh');
      panel.style.setProperty('--tmbk-position-maxw', `${Math.max(0, vw - edgePad * 2)}px`);
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      const room = {
        down: Math.max(0, bottom - edgePad - tr.bottom - offset),
        up: Math.max(0, tr.top - offset - vy - edgePad),
        left: Math.max(0, tr.left - offset - vx - edgePad),
        right: Math.max(0, right - edgePad - tr.right - offset),
      };
      const opposite = { down: 'up', up: 'down', left: 'right', right: 'left' } as const;
      // Keep legacy auto behavior vertical. Explicit lateral preferences flip
      // on the horizontal axis, with cross-axis alignment on the anchor's height.
      const preferred = side === 'auto' ? 'down' : side;
      const horizontal = preferred === 'left' || preferred === 'right';
      const required = horizontal ? width : height;
      const resolved = room[preferred] < required && room[opposite[preferred]] > room[preferred]
        ? opposite[preferred] : preferred;
      const available = horizontal ? Math.max(0, vh - edgePad * 2) : room[resolved];
      if (scrollViewport && height > available) {
        const shellHeight = height - scrollViewport.offsetHeight;
        panel.style.setProperty('--tmbk-popover-content-maxh',
          `${Math.max(0, Math.floor(available - shellHeight))}px`);
      }
      const panelHeight = panel.offsetHeight;

      const centerX = tr.left + tr.width / 2;
      const centerY = tr.top + tr.height / 2;
      const proposedLeft = horizontal
        ? (resolved === 'right' ? tr.right + offset : tr.left - offset - width)
        : align === 'start' ? tr.left : align === 'end' ? tr.right - width : centerX - width / 2;
      const proposedTop = horizontal
        ? (align === 'start' ? tr.top : align === 'end' ? tr.bottom - panelHeight : centerY - panelHeight / 2)
        : resolved === 'down' ? tr.bottom + offset : tr.top - offset - panelHeight;
      const left = Math.max(vx + edgePad, Math.min(proposedLeft, right - edgePad - width));
      const top = Math.max(vy + edgePad, Math.min(proposedTop, bottom - edgePad - panelHeight));
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
      panel.setAttribute('data-side', resolved);

      if (arrow) {
        const size = arrow.offsetWidth || 12;
        const arrowX = Math.max(8, Math.min(width - size - 8, centerX - left - size / 2));
        const arrowY = Math.max(8, Math.min(panelHeight - size - 8, centerY - top - size / 2));
        // Clear previous axis/edge styles when the resolved side changes.
        arrow.style.left = arrow.style.right = arrow.style.top = arrow.style.bottom = '';
        if (horizontal) {
          arrow.style.top = `${arrowY}px`;
          arrow.style[resolved === 'right' ? 'left' : 'right'] = `-${size / 2}px`;
          arrow.style.transform = resolved === 'right' ? 'rotate(315deg)' : 'rotate(135deg)';
        } else {
          arrow.style.left = `${arrowX}px`;
          arrow.style[resolved === 'down' ? 'top' : 'bottom'] = `-${size / 2}px`;
          arrow.style.transform = resolved === 'down' ? 'rotate(45deg)' : 'rotate(225deg)';
        }
      }
    };
    let rafId = requestAnimationFrame(() => { rafId = requestAnimationFrame(position); });
    window.addEventListener('resize', position, { passive: true });
    // Capture also receives scroll events from nested scroll containers.
    const onScroll = (event: Event) => {
      // Scrolling the portal content changes neither the anchor nor viewport.
      // Repositioning here previously reset overflow and caused visible jumps.
      if (event.target instanceof Node && panelRef.current?.contains(event.target)) return;
      position();
    };
    document.addEventListener('scroll', onScroll, true);
    window.visualViewport?.addEventListener('resize', position);
    window.visualViewport?.addEventListener('scroll', position);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', position);
      document.removeEventListener('scroll', onScroll, true);
      window.visualViewport?.removeEventListener('resize', position);
      window.visualViewport?.removeEventListener('scroll', position);
    };
  }, [triggerRef, anchorRect, anchorElement, panelRef, arrowRef, side, align, offset, edgePad, isOpen]);
}
