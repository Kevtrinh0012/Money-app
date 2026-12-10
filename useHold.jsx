import { useEffect, useRef, useState } from "react";

export const HOLD_MS = 550;

/**
 * Long-press gesture shared by Tab 3 cards (same feel as the subscription deck).
 * Returns pointer/keyboard handlers plus a `holding` flag for the press animation.
 * A tap still fires `onTap`; a hold fires `onHold` and swallows the click.
 */
export function useHold(onHold, onTap) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(null);
  const start = useRef(null);
  const held = useRef(false);

  const cancel = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    holding,
    handlers: {
      onPointerDown: (e) => {
        if (e.button > 0) return;
        held.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        setHolding(true);
        timer.current = setTimeout(() => {
          held.current = true;
          setHolding(false);
          navigator.vibrate?.(12);
          onHold();
        }, HOLD_MS);
      },
      onPointerMove: (e) => {
        if (!start.current) return;
        if (Math.abs(e.clientX - start.current.x) > 8 || Math.abs(e.clientY - start.current.y) > 8) {
          start.current = null;
          cancel();
        }
      },
      onPointerUp: () => {
        start.current = null;
        cancel();
      },
      onPointerLeave: () => {
        start.current = null;
        cancel();
      },
      onPointerCancel: () => {
        start.current = null;
        cancel();
      },
      onClick: (e) => {
        if (held.current) {
          held.current = false;
          e.preventDefault();
          return;
        }
        onTap?.(e);
      },
      onKeyDown: (e) => {
        if (e.key === "Enter" && !onTap) {
          e.preventDefault();
          onHold();
        }
      },
      onContextMenu: (e) => e.preventDefault(),
    },
  };
}

/** Thin bar that fills while the user holds. */
export function HoldBar({ holding, className = "bg-royal/15", fill = "bg-royal" }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute inset-x-5 bottom-2 h-1 overflow-hidden rounded-full ${holding ? className : "bg-transparent"}`}>
      <span
        className={`block h-full rounded-full ${fill}`}
        style={{ width: holding ? "100%" : "0%", transition: holding ? `width ${HOLD_MS}ms linear` : "width 150ms ease-out" }}
      />
    </span>
  );
}

export const daysUntil = (date) => {
  if (!date) return null;
  const end = new Date(`${date}T23:59:59`);
  if (Number.isNaN(end.getTime())) return null;
  return Math.max(0, Math.ceil((end - new Date()) / 86400000));
};
