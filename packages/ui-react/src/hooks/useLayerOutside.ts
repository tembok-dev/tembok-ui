import { useEffect } from 'react';

/** Internal shared outside-dismissal path. All overlays use the same pointer
 * event, so a pointerdown followed by mousedown/click cannot dismiss two layers.
 * The public useClickOutside hook retains its existing contract.
 */
const handledEvents = new WeakSet<Event>();

export function useLayerOutside(
  enabled: boolean,
  isTopLayer: () => boolean,
  isOutside: (event: PointerEvent) => boolean,
  dismiss: (event: PointerEvent) => void,
) {
  useEffect(() => {
    if (!enabled) return;
    const listener = (event: PointerEvent) => {
      if (event.defaultPrevented || handledEvents.has(event) || !isTopLayer() || !isOutside(event)) return;
      handledEvents.add(event);
      dismiss(event);
    };
    document.addEventListener('pointerdown', listener, true);
    return () => document.removeEventListener('pointerdown', listener, true);
  }, [enabled, isTopLayer, isOutside, dismiss]);
}
