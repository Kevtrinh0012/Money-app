import { TrendingUp } from "lucide-react";
import { masked, money } from "../format.js";

export default function InvestingCard({ portfolio, hidden }) {
  const h = portfolio.history;
  const min = Math.min(...h), max = Math.max(...h);
  const pts = h.map((v, i) => `${(i / (h.length - 1)) * 100},${36 - ((v - min) / (max - min)) * 32 - 2}`).join(" ");
  return (
    <section className="animate-rise">
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-lg font-bold tracking-tight text-ink">Investing</h2>
        <span className="text-sm text-muted">Portfolio</span>
      </div>
      <div className="glow-soft rounded-3xl bg-night p-5 text-white dark:bg-linear-to-br dark:from-surface dark:to-[#1A2550]">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-white/55">Total value</p>
            <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight">{hidden ? masked(6) : money(portfolio.value)}</p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
            <TrendingUp className="size-3.5" strokeWidth={2.4} /> +{portfolio.change}%
          </span>
        </div>
        <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="mt-4 h-14 w-full" aria-hidden="true">
          <polyline points={pts} fill="none" stroke="#6EE7B7" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="mt-4 flex h-2 gap-1 overflow-hidden rounded-full">
          {portfolio.allocation.map((a) => (
            <span key={a.label} className={`${a.color === "bg-ink" ? "bg-white" : a.color} rounded-full`} style={{ width: `${a.pct}%` }} />
          ))}
        </div>
        <ul className="mt-3 flex justify-between text-xs">
          {portfolio.allocation.map((a) => (
            <li key={a.label} className="text-white/60">
              {a.label} <span className="font-semibold text-white">{a.pct}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
