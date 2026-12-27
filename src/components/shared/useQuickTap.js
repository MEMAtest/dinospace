import { useCallback, useEffect, useMemo, useRef } from 'react';

// A button that answers as soon as a finger lands, even while another finger or
// a resting hand is on the screen. (Browsers only send a click for the first finger.)
export function useQuickTap(run) {
  const latest = useRef(run),
    touched = useRef(-1e9);
  useEffect(() => {
    latest.current = run;
  });
  const onPointerDown = useCallback((event) => {
    if (event.pointerType !== 'touch') return;
    touched.current = event.timeStamp;
    latest.current?.(event);
  }, []);
  const onClick = useCallback((event) => {
    // The click that follows a touch has already been answered.
    if (event.detail && event.timeStamp - touched.current < 1200) return;
    latest.current?.(event);
  }, []);
  return useMemo(() => ({ onPointerDown, onClick }), [onClick, onPointerDown]);
}
