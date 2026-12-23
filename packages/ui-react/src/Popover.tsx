// tembok/components/src/react/Popover.tsx (headless)
import {
  ReactNode,
  useRef, useId,
  useState,
  useCallback,
  cloneElement,
  ReactElement,
  useEffect,
  useLayoutEffect,
} from "react";
import { cx } from "./utils/variants";
import { usePosition, Side, Align, VirtualAnchor } from "./hooks/usePosition";
import { useEscapeKey } from "./hooks/useEscapeKey";
import { useLayerOutside } from "./hooks/useLayerOutside";
import { usePortalTheme } from "./hooks/usePortalTheme";
import { createPortal } from "react-dom";

type OpenMode = "click" | "hover";
export type PopoverChangeReason = "trigger" | "hover" | "outside" | "escape" | "select" | "tab";

const menuItemSelector = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], button, a[href]';

function menuItems(panel: HTMLElement) {
  return Array.from(panel.querySelectorAll<HTMLElement>(menuItemSelector)).filter(item =>
    item.closest('[role="menu"]') === panel &&
    !item.closest('[disabled], [aria-disabled="true"], [hidden], [inert], [aria-hidden="true"]') &&
    item.getClientRects().length > 0 && getComputedStyle(item).visibility !== "hidden");
}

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
  /** Let the trigger and its wrappers occupy the available container width. */
  fullWidth?: boolean;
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
  fullWidth = false,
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
  const [layerOrder, setLayerOrder] = useState(0);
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
  const menuEntryRef = useRef<"first" | "last">("first");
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
    if (!isOpen || trigger || role === "menu") return;
    virtualOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const raf = requestAnimationFrame(() => {
      const panel = panelRef.current;
      const first = panel?.querySelector<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])');
      (first ?? panel)?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen, trigger, role]);

  // A child surface is portaled outside its parent's stacking context.
  // Raise only nested surfaces, leaving standalone z-index behavior unchanged.
  useLayoutEffect(() => {
    if (!isOpen || !panelRef.current) return;
    const anchor = triggerRef.current ?? anchorElement;
    const nested = anchor?.closest('.tmbk-modal, .tmbk-sidebar');
    panelRef.current.toggleAttribute('data-tmbk-nested', !!nested);
  }, [isOpen, zIndex, anchorElement]);

  // When a Popover opens inside a modal/sidebar, keyboard interaction belongs
  // to its portaled panel. Restore parent focus on Escape via existing handler.
  useEffect(() => {
    if (!isOpen || !trigger || role === "menu") return;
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
  }, [isOpen, trigger, role]);

  // Copy the trigger's inherited design tokens into the body-level portal.
  // Controlled context menus fall back to the supplied element or app root.
  usePortalTheme(panelRef, () => triggerRef.current ?? anchorElement ?? document.documentElement, isOpen,
    [bgColor ? "--tmbk-bg" : "", bgColor ? "--tmbk-popover-bg" : "", textColor ? "--tmbk-fg" : "", textColor ? "--tmbk-popover-fg" : "", borderColor ? "--tmbk-border" : "", borderColor ? "--tmbk-popover-border" : ""].filter(Boolean));

  // Positioning engine (kept as-is)
  usePosition({ triggerRef, anchorRect, anchorElement, panelRef, arrowRef, side, align, offset, edgePad, isOpen });

  const isTopLayer = useEscapeKey(closeWithFocusReturn, isOpen, setLayerOrder);
  useLayerOutside(isOpen && openOn === "click", isTopLayer, event => {
    const target = event.target as Node | null;
    return !!panelRef.current && !panelRef.current.contains(target) &&
      !triggerRef.current?.contains(target) && !anchorElement?.contains(target);
  }, handleClose);

  const focusMenuOpener = () => {
    const opener = triggerRef.current?.querySelector<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])') ?? virtualOpenerRef.current;
    if (opener?.isConnected) opener.focus();
  };

  // Menu-only keyboard ownership. Rich Popover content retains its normal focus behavior.
  useEffect(() => {
    if (!isOpen || role !== "menu" || !panelRef.current) return;
    const panel = panelRef.current;
    if (!triggerRef.current) {
      virtualOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    const originalTabIndexes = new Map<HTMLElement, string | null>();
    const syncTabIndexes = () => {
      for (const item of menuItems(panel)) {
        if (!originalTabIndexes.has(item)) originalTabIndexes.set(item, item.getAttribute("tabindex"));
        item.tabIndex = -1;
      }
    };
    syncTabIndexes();
    const items = menuItems(panel);
    (items[menuEntryRef.current === "last" ? items.length - 1 : 0] ?? panel).focus();
    menuEntryRef.current = "first";
    const observer = new MutationObserver(syncTabIndexes);
    observer.observe(panel, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["disabled", "aria-disabled", "hidden", "inert", "aria-hidden", "role", "href"] });
    return () => {
      observer.disconnect();
      for (const [item, value] of originalTabIndexes) {
        if (value == null) item.removeAttribute("tabindex");
        else item.setAttribute("tabindex", value);
      }
    };
  }, [isOpen, role]);

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const panel = panelRef.current;
    if (role !== "menu" || !panel || !isTopLayer() || e.defaultPrevented || !panel.contains(e.target as Node)) return;
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable="true"], [role="listbox"]')) return;
    const items = menuItems(panel);
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Tab") {
      // Return to the opener before native Tab moves forward/backward from it.
      focusMenuOpener();
      changeOpen(false, "tab");
      return;
    }
    let next: number | undefined;
    if (e.key === "ArrowDown") next = index < 0 ? 0 : (index + 1) % items.length;
    if (e.key === "ArrowUp") next = index < 0 ? items.length - 1 : (index - 1 + items.length) % items.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = items.length - 1;
    if (next !== undefined) {
      e.preventDefault();
      e.stopPropagation();
      items[next]?.focus();
    } else if ((e.key === "Enter" || e.key === " ") && index >= 0) {
      const item = items[index];
      // Native buttons and Enter on links already provide activation.
      if (item.tagName !== "BUTTON" && !(item.tagName === "A" && e.key === "Enter")) {
        e.preventDefault();
        item.click();
      }
    }
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    const consumerKey = (trigger?.props as { onKeyDown?: (event: React.KeyboardEvent) => void } | undefined)?.onKeyDown;
    consumerKey?.(e);
    if (e.defaultPrevented || role !== "menu" || openOn !== "click" || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    e.stopPropagation();
    menuEntryRef.current = e.key === "ArrowUp" ? "last" : "first";
    if (isOpen && panelRef.current) {
      const items = menuItems(panelRef.current);
      (items[menuEntryRef.current === "last" ? items.length - 1 : 0] ?? panelRef.current).focus();
      menuEntryRef.current = "first";
    } else changeOpen(true, "trigger");
  };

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
    if (!closeOnSelect || !isTopLayer() || !panelRef.current?.contains(e.target as Node)) return;
    const target = e.target as HTMLElement;
    const clickable = target.closest(menuItemSelector);
    if (clickable && !clickable.closest('[disabled], [aria-disabled="true"]')) {
      const dataAttr = clickable.getAttribute("data-close-popover");
      if (dataAttr !== "false") {
        if (role === "menu" && panelRef.current?.contains(document.activeElement)) focusMenuOpener();
        changeOpen(false, "select");
      }
    }
  };

  // Clone trigger with events and ARIA
  const fallbackId = useId();
  const triggerId = (trigger?.props as { id?: string } | undefined)?.id || fallbackId;
  const panelId = useId();

  const triggerElement = trigger ? cloneElement(trigger, {
    onClick: handleTriggerClick,
    onKeyDown: handleTriggerKeyDown,
    onMouseEnter: handleMouseEnter,
    onMouseLeave: handleMouseLeave,
    "aria-haspopup": role,
    "aria-expanded": isOpen,
    "aria-controls": panelId,
    id: triggerId,
  } as any) : null;

  // CSS variable overrides to avoid style bleeding
  const variableOverrides: React.CSSProperties = {
    ['--tmbk-layer-offset' as string]: layerOrder * 2,
    ...(bgColor ? { ["--tmbk-bg" as any]: bgColor, ["--tmbk-popover-bg" as any]:bgColor } : null),
    ...(textColor ? { ["--tmbk-fg" as any]: textColor, ["--tmbk-popover-fg" as any]:textColor } : null),
    ...(borderColor ? { ["--tmbk-border" as any]: borderColor, ["--tmbk-popover-border" as any]:borderColor } : null),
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
      onKeyDown={handleMenuKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div ref={arrowRef} className="tmbk-popover-arrow" />
      <div className="tmbk-popover-scroll">{children}</div>
    </div>
  );

  return (
    <div className="tmbk-popover-root" data-full-width={fullWidth || undefined}>
      {trigger && <span ref={triggerRef} className="tmbk-popover-trigger">{triggerElement}</span>}
      {isOpen && typeof window !== "undefined" ? createPortal(panel, document.body) : null}
    </div>
  );
}
