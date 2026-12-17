import { useCallback, useEffect, useRef } from 'react';

/** One activation registry for dismissal and optional visual stacking. */
type Entry = { id: symbol; onOrder?: (index: number) => void };
const layers: Entry[] = [];

function notifyOrder() {
  layers.forEach((layer, index) => layer.onOrder?.(index));
}

export function isTopDismissLayer(id: symbol): boolean {
  return layers[layers.length - 1]?.id === id;
}

export function useDismissLayer(active: boolean, onOrder?: (index: number) => void) {
  const id = useRef(Symbol('tembok-overlay')).current;
  useEffect(() => {
    if (!active) return;
    const entry = { id, onOrder };
    layers.push(entry);
    notifyOrder();
    return () => {
      const index = layers.indexOf(entry);
      if (index !== -1) layers.splice(index, 1);
      notifyOrder();
    };
  }, [active, id, onOrder]);
  return useCallback(() => isTopDismissLayer(id), [id]);
}
