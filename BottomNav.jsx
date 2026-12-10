import { House, Layers, Target, User, Wallet } from "lucide-react";

export const TABS = [
  { id: "home", label: "Home", Icon: House },
  { id: "subs", label: "Subs & Invest", title: "Subscriptions & Investing", Icon: Layers },
  { id: "target", label: "Target", Icon: Target },
  { id: "paychecks", label: "Paychecks", Icon: Wallet },
  { id: "account", label: "Account", Icon: User },
];

export default function BottomNav({ active, onChange }) {
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[480px] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]">
      <ul className="flex w-full items-center justify-between gap-1 rounded-full bg-dock p-2 shadow-[0_20px_40px_-16px_rgba(14,15,18,0.6)] dark:shadow-[0_20px_40px_-16px_rgba(0,0,0,0.8)] dark:ring-1 dark:ring-line">
        {TABS.map(({ id, label, title, Icon }) => {
          const on = id === active;
          return (
            <li key={id} className={on ? "min-w-0" : ""}>
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={on ? "page" : undefined}
                aria-label={title || label}
                className={`flex h-12 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-all duration-300 active:scale-95 ${
                  on ? "glow bg-dock-active text-dock-active-ink" : "text-white/55 hover:text-white"
                }`}
              >
                <Icon className="size-5 shrink-0" strokeWidth={on ? 2.2 : 1.8} />
                <span className={on ? "truncate" : "sr-only"}>{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
