import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Bottom sheet shell shared by every editor. Keeps its last content while sliding out. */
export default function Sheet({ open, onClose, title, subtitle, label, children }) {
  const last = useRef({ title, subtitle, children });
  if (open) last.current = { title, subtitle, children };
  const view = open ? { title, subtitle, children } : last.current;

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
      inert={!open}
      style={{ visibility: open ? "visible" : "hidden", transition: open ? "none" : "visibility 0s 500ms" }}
    >
      <div onClick={onClose} className={`absolute inset-0 bg-[#0E0F12]/30 backdrop-blur-[2px] transition-opacity duration-300 dark:bg-black/50 ${open ? "opacity-100" : "opacity-0"}`} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label || view.title}
        className={`absolute inset-x-0 bottom-0 mx-auto max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[2rem] bg-surface px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] dark:border-t dark:border-line ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-line" />
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight text-ink">{view.title}</h2>
            {view.subtitle && <p className="truncate text-sm text-muted">{view.subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-full bg-canvas text-ink transition active:scale-90">
            <X className="size-5" />
          </button>
        </div>
        {view.children}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "h-12 w-full rounded-2xl border border-line bg-canvas px-4 text-base font-medium text-ink outline-none transition placeholder:text-muted/70 focus:border-royal focus:ring-4 focus:ring-royal/15";

export const primaryBtn =
  "glow h-14 w-full rounded-full bg-solid text-[15px] font-semibold text-on-solid transition active:scale-[0.98] disabled:bg-solid/25 disabled:shadow-none";

export function Swatches({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-2.5" role="radiogroup">
      {options.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={`Colour ${c.replace(/^bg-\[?|\]$/g, "")}`}
          onClick={() => onChange(c)}
          className={`size-9 rounded-full ${c} ring-offset-2 ring-offset-surface transition active:scale-90 ${value === c ? "ring-2 ring-ink" : ""}`}
        />
      ))}
    </div>
  );
}

/** Keeps only digits and a single decimal point. */
export const cleanAmount = (v) => v.replace(/[^0-9.]/g, "").replace(/(\..*?)\..*/, "$1");
