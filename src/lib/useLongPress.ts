import { useCallback, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

const DEFAULT_DELAY_MS = 500;
/** Cancel the long-press if the pointer drifts further than this before the timer fires —
 * distinguishes a hold from the start of a scroll/drag gesture. */
const MOVE_CANCEL_PX = 10;

export interface LongPressHandlers {
  onPointerDown: (event: ReactPointerEvent) => void;
  onPointerMove: (event: ReactPointerEvent) => void;
  onPointerUp: (event: ReactPointerEvent) => void;
  onPointerCancel: () => void;
  onPointerLeave: () => void;
  /** Read (and clear) by the caller's onClick to suppress the click that a completed long-press
   * would otherwise also fire (spec.md AC4: long-pressing selects; it should not also open the
   * Viewer via the trailing click/pointerup). */
  consumeSuppressedClick: () => boolean;
}

/**
 * AC4: "Hovering (desktop) or long-pressing (touch) a tile reveals the round selection mark."
 * PhotoTile's hover reveal is pure CSS (`.lm-tile:hover .lm-tile__corner`); there is no
 * touch-equivalent built into the design system, so this hook supplies it — a held pointer
 * (touch or otherwise) past `delayMs` fires `onLongPress` once and marks the trailing click as
 * one to suppress, so the tile enters selection instead of also opening the Viewer.
 */
export function useLongPress(onLongPress: () => void, delayMs = DEFAULT_DELAY_MS): LongPressHandlers {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);

  const clear = useCallback(() => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startRef.current = null;
  }, []);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent) => {
      startRef.current = { x: event.clientX, y: event.clientY };
      timerRef.current = setTimeout(() => {
        suppressClickRef.current = true;
        onLongPress();
      }, delayMs);
    },
    [onLongPress, delayMs],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent) => {
      const start = startRef.current;
      if (!start) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) clear();
    },
    [clear],
  );

  const onPointerUp = useCallback(
    (_event: ReactPointerEvent) => {
      clear();
    },
    [clear],
  );

  const consumeSuppressedClick = useCallback(() => {
    if (!suppressClickRef.current) return false;
    suppressClickRef.current = false;
    return true;
  }, []);

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: clear,
    onPointerLeave: clear,
    consumeSuppressedClick,
  };
}
