import { useEffect } from 'react';
import { useDismissLayer } from './useDismissLayer';

/**
 * Custom hook to handle Escape key press
 * Used by Modal, Popover, and SideBar for keyboard accessibility
 */
export function useEscapeKey(
  handler: (event: KeyboardEvent) => void,
  enabled: boolean = true,
  onOrder?: (index: number) => void
) {
  const isTop = useDismissLayer(enabled, onOrder);
  useEffect(() => {
    if (!enabled) return;

    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && isTop()) {
        event.preventDefault();
        handler(event);
      }
    };

    document.addEventListener('keydown', listener, true);

    return () => {
      document.removeEventListener('keydown', listener, true);
    };
  }, [handler, enabled, isTop]);
  return isTop;
}
