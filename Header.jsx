import { useState } from "react";
import { Bell } from "lucide-react";
import ThemeToggle from "./ThemeToggle.jsx";

export default function Header({ name, theme, onTheme }) {
  const [unread, setUnread] = useState(true);
  return (
    <header className="flex items-center justify-between gap-3 pt-2">
      <div className="min-w-0">
        <h1 className="truncate text-[26px] font-bold leading-tight tracking-tight text-ink">Hello, {name}</h1>
        <p className="mt-0.5 text-[15px] text-muted">Welcome back</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <ThemeToggle theme={theme} onChange={onTheme} />
        <button
          type="button"
          onClick={() => setUnread(false)}
          aria-label={unread ? "Notifications, 2 unread" : "Notifications"}
          className="relative grid size-12 place-items-center rounded-2xl border border-line bg-surface text-ink shadow-[0_1px_2px_rgba(14,15,18,0.04)] transition hover:bg-surface/70 active:scale-95"
        >
          <Bell className="size-5" strokeWidth={1.8} />
          {unread && <span className="glow absolute right-3 top-3 size-2.5 rounded-full bg-electric ring-2 ring-surface" />}
        </button>
      </div>
    </header>
  );
}

/** Title row used on the Subscriptions, Target and Account tabs. */
export function PageHeader({ title, subtitle, theme, onTheme }) {
  return (
    <header className="flex items-center justify-between gap-3 pt-2">
      <div className="min-w-0">
        <h1 className="truncate text-[26px] font-bold leading-tight tracking-tight text-ink">{title}</h1>
        <p className="mt-0.5 text-[15px] text-muted">{subtitle}</p>
      </div>
      <ThemeToggle theme={theme} onChange={onTheme} />
    </header>
  );
}
