import { useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePosition, type Side, type Align } from './hooks/usePosition';
import { usePortalTheme } from './hooks/usePortalTheme';

export type TooltipProps = {
  children: ReactNode;
  delay?: number;
  /** Dark floating surface by default; inherit the surrounding palette to opt out. */
  appearance?: 'dark' | 'inherit';
  side?: Side;
  align?: Align;
  onDismiss?: () => void;
} & ({ trigger: ReactElement; anchorElement?: never } | { trigger?: never; anchorElement: Element | null });

let warmUntil = 0;

/** A passive description. Shared mode is driven by the caller's active hover/focus anchor. */
export function Tooltip({trigger, anchorElement, children, delay = 350, appearance = 'dark', side = 'up', align, onDismiss}: TooltipProps) {
  const id = useId();
  const host = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Element | null>(null);
  const [shown, setShown] = useState<Element | null>(null);
  const anchor = trigger ? active : anchorElement;
  const open = !!anchor && anchor === shown;

  useLayoutEffect(() => {
    if (!trigger) return;
    const node = host.current?.firstElementChild;
    if (!node) return;
    let hovering = false;
    let focused = node.matches(':focus-within');
    const enter = () => { hovering = true; setActive(node); };
    const leave = () => { hovering = false; if (!focused) setActive(null); };
    const focus = () => { focused = true; setActive(node); };
    const blur = () => { focused = false; if (!hovering) setActive(null); };
    node.addEventListener('mouseenter', enter);
    node.addEventListener('mouseleave', leave);
    node.addEventListener('focusin', focus);
    node.addEventListener('focusout', blur);
    if (focused) focus();
    return () => {
      node.removeEventListener('mouseenter', enter);
      node.removeEventListener('mouseleave', leave);
      node.removeEventListener('focusin', focus);
      node.removeEventListener('focusout', blur);
      setActive(null);
    };
  }, [trigger?.type, trigger?.key]);

  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useLayoutEffect(() => {
    if (!anchor) { setShown(null); return; }
    let timer: number | undefined;
    if (delay <= 0 || Date.now() < warmUntil || anchor.matches(':focus-within')) setShown(anchor);
    else timer = window.setTimeout(() => setShown(anchor), delay);
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      window.clearTimeout(timer);
      if (document.getElementById(id)) event.preventDefault();
      setShown(null);
      setActive(null);
      dismiss.current?.();
    };
    window.addEventListener('keydown', escape, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', escape, true);
    };
  }, [anchor, delay, id]);

  useLayoutEffect(() => {
    if (!anchor || !open) return;
    const attr = 'aria-describedby';
    anchor.setAttribute(attr, [anchor.getAttribute(attr), id].filter(Boolean).join(' '));
    return () => {
      warmUntil = Date.now() + 450;
      const rest = anchor.getAttribute(attr)?.split(/\s+/).filter(token => token !== id).join(' ');
      if (rest) anchor.setAttribute(attr, rest);
      else anchor.removeAttribute(attr);
    };
  }, [anchor, open, id]);

  usePortalTheme(panel, () => anchor ?? null, open);
  usePosition({triggerRef: host, anchorElement: anchor, panelRef: panel, isOpen: open, side, align});

  return <>
    {trigger && <span ref={host} style={{display:'contents'}}>{trigger}</span>}
    {open && createPortal(<div role="tooltip" id={id} ref={panel} className="tmbk-tooltip" data-appearance={appearance}>{children}</div>, document.body)}
  </>;
}
