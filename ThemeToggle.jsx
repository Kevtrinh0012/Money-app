import { Moon, Sun } from "lucide-react";

/** Pill switch with a sliding sun/moon knob. */
export default function ThemeToggle({ theme, onChange }) {
  const dark = theme === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={() => onChange(dark ? "light" : "dark")}
      className="relative flex h-12 w-[84px] shrink-0 items-center justify-between rounded-2xl border border-line bg-surface px-3 text-muted shadow-[0_1px_2px_rgba(14,15,18,0.04)] transition active:scale-95"
    >
      <Sun className="size-4" strokeWidth={2} />
      <Moon className="size-4" strokeWidth={2} />
      <span
        className={`absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-xl transition-all duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
          dark ? "glow left-[calc(100%-2.5rem)] bg-royal text-white" : "left-1 bg-solid text-on-solid"
        }`}
      >
        {dark ? <Moon className="size-4" strokeWidth={2.2} /> : <Sun className="size-4" strokeWidth={2.2} />}
      </span>
    </button>
  );
}
