// tembok/components/src/react/Popover.tsx (headless)
import {
  ReactNode,
  useRef,
  useState,
  useCallback,
  cloneElement,
  ReactElement,
  RefObject,
  useEffect,
  useLayoutEffect,
} from "react";
import { cx } from "./utils/variants";
import { usePosition, Side, Align, VirtualAnchor } from "./hooks/usePosition";
import { useEscapeKey } from "./hooks/useEscapeKey";
import { usePortalTheme } from "./hooks/usePortalTheme";
import { createPortal } from "react-dom";

type OpenMode = "click" | "hover";
export type PopoverChangeReason = "trigger" | "hover" | "outside" | "escape" | "select";

/**
 * Headless Popover — attach a floating panel to any trigger element.
 *
 * • Works with click or hover (`openOn="click" | "hover"`).  
 * • Auto-positions with arrow + collision handling.  
 * • Closes on outside click, Escape, or selecting an item (unless `data-close-popover="false"`).  
 * • You control all styling via `panelClassName` + your CSS.
 *
 * Example:
 * ```tsx
 * <Popover
 *   trigger={<button>Options</button>}
 *   side="down"
 *   align="start"
 *   panelClassName="rounded-md border bg-bg p-2"
 * >
 *   <button className="block px-2 py-1">Edit</button>
 *   <button className="block px-2 py-1">Delete</button>
 * </Popover>
 * ```
 */

export interface PopoverProps {
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: PopoverChangeReason) => void;
  anchorRect?: VirtualAnchor | DOMRect | null;
  anchorElement?: HTMLElement | null;
  ariaLabel?: string;
  children: ReactNode;
  openOn?: OpenMode;
  side?: Side;
  align?: Align;
  offset?: number;
  edgePad?: number;
  /** Extra class for the panel (keep it headless) */
  panelClassName?: string;
  closeOnSelect?: boolean;
  role?: "dialog" | "menu" | "listbox" | "tree" | "grid";

  /** Optional theme overrides (wired to CSS variables) */
  bgColor?: string;     // maps to --tmbk-bg
  textColor?: string;   // maps to --tmbk-fg
  borderColor?: string; // maps to --tmbk-border

  /** Optional: add/remove the theme scope class here if you prefer local scoping */
  themeScoped?: boolean; // default true: adds "tmbk-theme" on the panel

  /** Optional: override z-index for this popover panel */
  zIndex?: number;
  /** Maximum inner scroll viewport height, used by compact Dropdown. */
  scrollMaxHeight?: number;
}

/**
 * Floating content attached to a trigger or virtual anchor, with collision-aware placement.
 * Use `open` plus `onOpenChange` for controlled menus; otherwise use `defaultOpen`.
 * @example
 * <Popover trigger={<button>Details</button>} side="down">Content</Popover>
 */
export function Popover({
  trigger,
  open,
  defaultOpen = false,
  onOpenChange,
  anchorRect,
  anchorElement,
  ariaLabel,
  children,
  openOn = "click",
  side = "auto",
  align = "center",
  offset = 10,
  edgePad = 16,
  panelClassName,
  closeOnSelect = true,
  role = "dialog",
  bgColor,
  textColor,
  borderColor,
  themeScoped = true,
  zIndex,
  scrollMaxHeight,
}: PopoverProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = open ?? internalOpen;
  const changeOpen = useCallback((next: boolean, reason: PopoverChangeReason) => {
    if (open === undefined) setInternalOpen(next);
    if (next !== isOpen) onOpenChange?.(next, reason);
  }, [open, isOpen, onOpenChange]);
  const triggerRef = useRef<HTMLSpanElement>(null!);
  const panelRef = useRef<HTMLDivElement>(null!);
  const arrowRef = useRef<HTMLDivElement>(null!);
  const virtualOpenerRef = useRef<HTMLElement | null>(null);
  const hoverTimeoutRef = useRef<{
    enter?: ReturnType<typeof setTimeout>;
    leave?: ReturnType<typeof setTimeout>;
  }>({});

  const handleClose = useCallback(() => changeOpen(false, "outside"), [changeOpen]);
  const closeWithFocusReturn = useCallback(() => {
    changeOpen(false, "escape");
    const target = document.activeElement;
    if (panelRef.current?.contains(target)) {
      const trigger = triggerRef.current?.querySelector<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])');
      const opener = trigger ?? virtualOpenerRef.current;
      if (opener?.isConnected) opener.focus();
    }
  }, [changeOpen]);

  // Triggerless menus own focus on open; normal Popover behavior is unchanged.
  useEffect(() => {
    if (!isOpen || trigger) return;
    virtualOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const raf = requestAnimationFrame(() => {
      const panel = panelRef.current;
      const first = panel?.querySelector<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])');
      (first ?? panel)?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen, trigger]);

  // A child surface is portaled outside its parent's stacking context.
  // Raise only nested surfaces, leaving standalone z-index behavior unchanged.
  useLayoutEffect(() => {
    if (!isOpen || !panelRef.current || zIndex != null) return;
    const anchor = triggerRef.current ?? anchorElement;
    const nested = anchor?.closest('.tmbk-modal, .tmbk-sidebar');
    if (nested) panelRef.current.style.zIndex = '2147483647';
  }, [isOpen, zIndex, anchorElement]);

  // When a Popover opens inside a modal/sidebar, keyboard interaction belongs
  // to its portaled panel. Restore parent focus on Escape via existing handler.
  useEffect(() => {
    if (!isOpen || !trigger) return;
    const anchor = triggerRef.current;
    if (!anchor?.closest('.tmbk-modal, .tmbk-sidebar')) return;
    const panel = panelRef.current;
    if (!panel) return;
    const selector = 'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusables = () => Array.from(panel.querySelectorAll<HTMLElement>(selector))
      .filter(el => !el.closest('[hidden], [inert]') && el.getClientRects().length > 0);
    (focusables()[0] ?? panel).focus();
    const onTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || event.defaultPrevented || !isTopLayer()) return;
      const items = focusables();
      if (!items.length) { event.preventDefault(); panel.focus(); return; }
      const active = document.activeElement;
      if (!panel.contains(active) || (event.shiftKey && active === items[0]) ||
        (!event.shiftKey && active === items[items.length - 1])) {
        event.preventDefault();
        (event.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    };
    document.addEventListener('keydown', onTab, true);
    return () => document.removeEventListener('keydown', onTab, true);
  }, [isOpen, trigger]);

  // Copy the trigger's inherited design tokens into the body-level portal.
  // Controlled context menus fall back to the supplied element or app root.
  usePortalTheme(panelRef, () => triggerRef.current ?? anchorElement ?? document.documentElement, isOpen,
    [bgColor ? "--tmbk-bg" : "", textColor ? "--tmbk-fg" : "", borderColor ? "--tmbk-border" : ""].filter(Boolean));

  // Positioning engine (kept as-is)
  usePosition({ triggerRef, anchorRect, anchorElement, panelRef, arrowRef, side, align, offset, edgePad, isOpen });

  // Local click-outside (click-mode only)
  function useClickOutside(
    ref: RefObject<HTMLElement>,
    handler: () => void,
    active = true,
    extraIgnoreRefs: RefObject<HTMLElement>[] = []
  ) {
    useEffect(() => {
      if (!active) return;

      const onPointerDown = (event: PointerEvent) => {
        const panel = ref.current;
        if (!panel) return;

        const target = event.target as Node | null;
        const clickedInPanel = panel.contains(target);
        const clickedInIgnored = extraIgnoreRefs.some(
          (r) => r.current && r.current.contains(target)
        );
        if (!clickedInPanel && !clickedInIgnored && isTopLayer()) handler();
      };

      document.addEventListener("pointerdown", onPointerDown, { capture: true });
      return () => document.removeEventListener("pointerdown", onPointerDown, { capture: true });
    }, [ref, handler, active, extraIgnoreRefs]);
  }

  const isTopLayer = useEscapeKey(closeWithFocusReturn, isOpen);
  useClickOutside(panelRef, handleClose, isOpen && openOn === "click", [triggerRef]);

  // Trigger handlers
  const handleTriggerClick = (e: React.MouseEvent) => {
    const consumerClick = (trigger?.props as { onClick?: (event: React.MouseEvent) => void } | undefined)?.onClick;
    consumerClick?.(e);
    if (e.defaultPrevented || openOn !== "click") return;
    e.preventDefault();
    e.stopPropagation();
    changeOpen(!isOpen, "trigger");
  };

  const handleMouseEnter = () => {
    if (openOn === "hover") {
      clearTimeout(hoverTimeoutRef.current.leave);
      hoverTimeoutRef.current.enter = setTimeout(() => changeOpen(true, "hover"), 80);
    }
  };

  const handleMouseLeave = () => {
    if (openOn === "hover") {
      clearTimeout(hoverTimeoutRef.current.enter);
      hoverTimeoutRef.current.leave = setTimeout(() => changeOpen(false, "hover"), 120);
    }
  };

  const handlePanelClick = (e: React.MouseEvent) => {
    if (!closeOnSelect) return;
    const target = e.target as HTMLElement;
    const clickable = target.closest('a, button, [role="menuitem"]');
    if (clickable) {
      const dataAttr = clickable.getAttribute("data-close-popover");
      if (dataAttr !== "false") changeOpen(false, "select");
    }
  };

  // Clone trigger with events and ARIA
  const triggerId = useRef(`tmbk-popover-trigger-${Math.random().toString(36).slice(2)}`).current;
  const panelId = useRef(`tmbk-popover-panel-${Math.random().toString(36).slice(2)}`).current;

  const triggerElement = trigger ? cloneElement(trigger, {
    onClick: handleTriggerClick,
    onMouseEnter: handleMouseEnter,
    onMouseLeave: handleMouseLeave,
    "aria-haspopup": role,
    "aria-expanded": isOpen,
    "aria-controls": panelId,
    id: triggerId,
  } as any) : null;

  // CSS variable overrides to avoid style bleeding
  const variableOverrides: React.CSSProperties = {
    ...(bgColor ? { ["--tmbk-bg" as any]: bgColor } : null),
    ...(textColor ? { ["--tmbk-fg" as any]: textColor } : null),
    ...(borderColor ? { ["--tmbk-border" as any]: borderColor } : null),
    ...(zIndex != null ? { zIndex } : null),
    ...(scrollMaxHeight != null ? { ["--tmbk-popover-scroll-limit" as string]: `${scrollMaxHeight}px` } : null),
  };

  const panel = (
    <div
      ref={panelRef}
      id={panelId}
      role={role}
      tabIndex={-1}
      aria-labelledby={trigger ? triggerId : undefined}
      aria-label={!trigger ? ariaLabel : undefined}
      className={cx(
        "tmbk-popover",
        themeScoped && "tmbk-theme",
        panelClassName
      )}
      data-open={isOpen ? "true" : "false"}
      data-side={side}
      data-align={align}
      // Keep it headless: style only sets CSS vars when provided
      style={variableOverrides}
      onClick={handlePanelClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div ref={arrowRef} className="tmbk-popover-arrow" />
      <div className="tmbk-popover-scroll">{children}</div>
    </div>
  );

  return (
    <div className="tmbk-popover-root">
      {trigger && <span ref={triggerRef} className="tmbk-popover-trigger">{triggerElement}</span>}
      {isOpen && typeof window !== "undefined" ? createPortal(panel, document.body) : null}
    </div>
  );
}
