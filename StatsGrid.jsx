import { CalendarCheck, Flame, PiggyBank, Trophy } from "lucide-react";
import { masked, money } from "../format.js";
import { daysUntil } from "../useHold.jsx";
import { streakOf } from "./TargetSavings.jsx";

export default function StatsGrid({ goals, monthly, hidden }) {
  const saved = goals.reduce((s, g) => s + g.saved, 0);
  const target = goals.reduce((s, g) => s + g.target, 0);
  const ratio = (g) => (g.target > 0 ? Math.min(1, g.saved / g.target) : 0);
  const closest = [...goals].sort((a, b) => ratio(b) - ratio(a))[0];
  const days = goals.map((g) => daysUntil(g.deadline)).filter((d) => d != null);
  const streak = streakOf(monthly);
  const show = (n) => (hidden ? masked() : money(n).replace(/\.00$/, ""));
  const stats = [
    { label: "Total saved", value: show(saved), sub: `of ${show(target)}`, Icon: PiggyBank },
    { label: "Saving streak", value: `${streak} ${streak === 1 ? "month" : "months"}`, sub: "Keep it going", Icon: Flame, accent: true },
    { label: "Closest goal", value: closest ? `${Math.round(ratio(closest) * 100)}%` : "—", sub: closest?.name ?? "No goals yet", Icon: Trophy },
    { label: "Active goals", value: goals.length, sub: days.length ? `${Math.min(...days)} days to next` : "No deadlines set", Icon: CalendarCheck },
  ];
  return (
    <section className="animate-rise">
      <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">Your stats</h2>
      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ label, value, sub, Icon, accent }) => (
          <div key={label} className={`rounded-3xl p-4 ${accent ? "glow bg-royal text-white" : "elevate bg-surface text-ink shadow-[0_1px_2px_rgba(14,15,18,0.04)]"}`}>
            <span className={`grid size-9 place-items-center rounded-full ${accent ? "bg-white/15" : "bg-canvas"}`}>
              <Icon className={`size-4 ${accent ? "fill-orange-400 text-orange-400" : ""}`} strokeWidth={1.8} />
            </span>
            <p className={`mt-3 text-[13px] ${accent ? "text-white/70" : "text-muted"}`}>{label}</p>
            <p className="mt-0.5 text-[22px] font-bold leading-tight tracking-tight">{value}</p>
            <p className={`truncate text-xs ${accent ? "text-white/60" : "text-muted"}`}>{sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
