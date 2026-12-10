import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Plus, X } from "lucide-react";
import { expensePoolId } from "../budget.js";
import { CycleBanner, CyclePill } from "./CycleSheet.jsx";
import { expensesIn, fmtDay, spentByCategory } from "../cycle.js";
import { masked, money } from "../format.js";

const W = 320;
const H = 130;
const PAD = { t: 26, r: 10, b: 22, l: 10 };

function TrendChart({ labels, current, previous }) {
  const [idx, setIdx] = useState(current.length - 1);
  const max = Math.max(1, ...current, ...previous) * 1.1;
  const x = (i) => PAD.l + (i * (W - PAD.l - PAD.r)) / (labels.length - 1);
  const y = (v) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);

  const path = (arr) => {
    // Smooth curve through points (cardinal-style control points)
    return arr
      .map((v, i) => {
        if (i === 0) return `M${x(0)},${y(v)}`;
        const x0 = x(i - 1), y0 = y(arr[i - 1]), x1 = x(i), y1 = y(v);
        const cx = (x0 + x1) / 2;
        return `C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
      })
      .join(" ");
  };
  const cur = useMemo(() => path(current), [current]);
  const prev = useMemo(() => path(previous), [previous]);
  const area = `${cur} L${x(current.length - 1)},${H - PAD.b} L${x(0)},${H - PAD.b} Z`;

  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (labels.length - 1));
    setIdx(Math.max(0, Math.min(labels.length - 1, i)));
  };

  const tipX = x(idx);
  const tipY = y(current[idx]);
  const tipW = 62;
  const tipLeft = Math.max(0, Math.min(W - tipW, tipX - tipW / 2));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">Spending trend</p>
        <div className="flex items-center gap-3 text-[11px] font-medium text-muted">
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-royal" />This week</span>
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-periwinkle" />Last week</span>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-pan-y select-none overflow-visible"
        onPointerMove={pick}
        onPointerDown={pick}
        role="img"
        aria-label={`Spending this week. ${labels[idx]}: ${money(current[idx])}`}
      >
        <defs>
          <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--color-royal)" }} stopOpacity="0.18" />
            <stop offset="100%" style={{ stopColor: "var(--color-royal)" }} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((t) => (
          <line key={t} x1={PAD.l} x2={W - PAD.r} y1={PAD.t + t * (H - PAD.t - PAD.b)} y2={PAD.t + t * (H - PAD.t - PAD.b)} className="stroke-line" strokeDasharray="3 4" />
        ))}
        <path d={prev} fill="none" className="stroke-periwinkle" strokeWidth="2" strokeLinecap="round" />
        <path d={area} fill="url(#trendFill)" />
        <path d={cur} fill="none" className="stroke-royal" strokeWidth="2.5" strokeLinecap="round" />
        <line x1={tipX} x2={tipX} y1={tipY} y2={H - PAD.b} strokeDasharray="2 3" className="stroke-royal transition-all duration-200" />
        <circle cx={tipX} cy={tipY} r="5" strokeWidth="2.5" className="fill-surface stroke-royal transition-all duration-200" />
        <g className="transition-transform duration-200" style={{ transform: `translate(${tipLeft}px, ${Math.max(0, tipY - 30)}px)` }}>
          <rect width={tipW} height="20" rx="10" className="fill-royal" />
          <text x={tipW / 2} y="14" textAnchor="middle" fontSize="11" fontWeight="600" fill="white">{money(current[idx]).replace(/\.\d+$/, "")}</text>
        </g>
        {labels.map((l, i) => (
          <text key={l} x={x(i)} y={H - 4} textAnchor="middle" fontSize="11" fontWeight={i === idx ? 700 : 500} className={i === idx ? "fill-ink" : "fill-muted"}>
            {l}
          </text>
        ))}
      </svg>
    </div>
  );
}

function Breakdown({ items }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  return (
    <div className="mt-5">
      <div className="flex h-2.5 gap-1 overflow-hidden rounded-full">
        {items.map((i) => (
          <span key={i.label + i.color} className={`${i.color} rounded-full transition-all duration-700`} style={{ width: `${(i.value / total) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
        {items.map((i) => (
          <li key={i.label + i.color} className="flex items-center justify-between text-[13px]">
            <span className="flex items-center gap-2 text-muted"><span className={`size-2 rounded-full ${i.color}`} />{i.label}</span>
            <span className="font-semibold text-ink">{Math.round((i.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function IncomeExpense({ incomeOverride = null, categories, expenses, pools = [], mainId, win, trend, hidden, onLogExpense, onEditExpense, onDeleteExpense, onEditCycle }) {
  const show = (n) => (hidden ? masked() : money(n));
  const inCycle = expensesIn(expenses, win);
  const spentBy = spentByCategory(expenses, win);
  const expenseCats = categories.filter((c) => c.type === "expense");
  const income = incomeOverride ?? categories.filter((c) => c.type === "income").reduce((s, c) => s + c.amount, 0);
  const budget = expenseCats.reduce((s, c) => s + c.amount, 0);
  const spent = Math.round(inCycle.reduce((s, e) => s + e.amount, 0) * 100) / 100;
  const left = budget - spent;
  const perDay = win.daysLeft > 0 ? Math.max(0, left) / win.daysLeft : 0;
  const net = income - spent;
  const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
  const uncategorized = Object.entries(spentBy).filter(([id]) => !expenseCats.some((c) => c.id === id)).reduce((s, [, v]) => s + v, 0);
  const breakdown = [
    ...expenseCats.filter((c) => spentBy[c.id] > 0).map((c) => ({ label: c.name, value: spentBy[c.id], color: c.color })),
    ...(uncategorized > 0 ? [{ label: "Uncategorized", value: uncategorized, color: "bg-line" }] : []),
  ];
  // Pool progress for this cycle: what's been drawn vs. what the pool held when the cycle began.
  const poolById = Object.fromEntries(pools.map((p) => [p.id, p]));
  const drawnBy = {};
  for (const e of inCycle) {
    const id = expensePoolId(e, pools);
    drawnBy[id] = (drawnBy[id] ?? 0) + e.amount;
  }
  const poolRows = pools
    .filter((p) => p.id !== mainId)
    .map((p) => {
      const used = Math.round((drawnBy[p.id] ?? 0) * 100) / 100;
      const start = Math.max(0, p.balance + used);
      return { ...p, used, start, pct: start > 0 ? Math.min(100, (used / start) * 100) : used > 0 ? 100 : 0 };
    });
  const [showAll, setShowAll] = useState(false);
  const recent = showAll ? inCycle : inCycle.slice(0, 4);

  return (
    <section className="animate-rise">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="text-lg font-bold tracking-tight text-ink">Budget & Spending</h2>
        <CyclePill win={win} onClick={onEditCycle} />
      </div>
      <div className="elevate rounded-3xl bg-surface p-5 shadow-[0_1px_2px_rgba(14,15,18,0.04)]">
        <CycleBanner win={win} />
        <div className="mt-4 grid grid-cols-2 divide-x divide-line">
          <div className="pr-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Income</span>
              <span className="grid size-8 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400">
                <ArrowUpRight className="size-4" strokeWidth={2.4} />
              </span>
            </div>
            <p className="mt-2 truncate text-[22px] font-bold tracking-tight text-ink">{show(income)}</p>
          </div>
          <div className="pl-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Spent</span>
              <span className="grid size-8 place-items-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-400/15 dark:text-rose-400">
                <ArrowDownRight className="size-4" strokeWidth={2.4} />
              </span>
            </div>
            <p className="mt-2 truncate text-[22px] font-bold tracking-tight text-ink">{show(spent)}</p>
            <p className="truncate text-xs text-muted">of {show(budget)} budget</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="h-2.5 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
            <span
              className={`block h-full rounded-full transition-all duration-700 ${left < 0 ? "bg-rose-500" : "bg-royal"}`}
              style={{ width: `${budget > 0 ? Math.min(100, (spent / budget) * 100) : spent > 0 ? 100 : 0}%` }}
            />
          </div>
          <p className="mt-2 text-[13px] text-muted">
            {left >= 0 ? (
              <>
                <span className="font-semibold text-ink">{show(left)}</span> left this cycle
                {win.daysLeft > 0 && <> · about <span className="font-semibold text-ink">{show(perDay)}</span>/day</>}
              </>
            ) : (
              <>
                <span className="font-semibold text-rose-500">{show(-left)}</span> over budget this cycle
              </>
            )}
          </p>
        </div>

        <p className="mt-4 rounded-2xl bg-canvas px-3.5 py-2.5 text-[13px] text-muted">
          You kept <span className="font-semibold text-ink">{show(net)}</span> — {income > 0 ? Math.round((net / income) * 100) : 0}% of what came in.
        </p>

        {expenseCats.length > 0 && (
          <ul className="mt-5 space-y-3 border-t border-line pt-4">
            {expenseCats.map((c) => {
              const s = spentBy[c.id] ?? 0;
              const over = c.amount > 0 ? s > c.amount : s > 0;
              const pct = c.amount > 0 ? Math.min(100, (s / c.amount) * 100) : s > 0 ? 100 : 0;
              return (
                <li key={c.id}>
                  <div className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                      <span className={`size-2 shrink-0 rounded-full ${c.color}`} />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className={`shrink-0 font-medium ${over ? "text-rose-500" : "text-muted"}`}>
                      {show(s)} / {show(c.amount)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
                    <span className={`block h-full rounded-full transition-all duration-700 ${over ? "bg-rose-500" : c.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {poolRows.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-sm font-semibold text-ink">Pools this cycle</p>
            <ul className="mt-3 space-y-3">
              {poolRows.map((p) => (
                <li key={p.id}>
                  <div className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                      <span className={`size-2 shrink-0 rounded-full ${p.dot}`} />
                      <span className="truncate">{p.label}</span>
                    </span>
                    <span className={`shrink-0 font-medium ${p.balance < 0 ? "text-rose-500" : "text-muted"}`}>
                      {show(p.used)} spent · {show(p.balance)} left
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
                    <span className={`block h-full rounded-full transition-all duration-700 ${p.balance < 0 ? "bg-rose-500" : p.dot}`} style={{ width: `${p.pct}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 border-t border-line pt-4">
          <TrendChart labels={trend.labels} current={trend.thisWeek} previous={trend.lastWeek} />
          {breakdown.length > 0 && <Breakdown items={breakdown} />}
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink">Expenses this cycle</p>
            <button
              type="button"
              onClick={onLogExpense}
              className="glow flex h-9 shrink-0 items-center gap-1 rounded-full bg-solid pl-2.5 pr-3.5 text-[13px] font-semibold text-on-solid transition active:scale-95"
            >
              <Plus className="size-4" strokeWidth={2.4} /> Log
            </button>
          </div>
          {inCycle.length === 0 ? (
            <p className="mt-3 rounded-2xl bg-canvas px-3.5 py-3 text-center text-[13px] text-muted">No expenses logged in this cycle yet.</p>
          ) : (
            <ul className="mt-2">
              {recent.map((e) => {
                const c = catById[e.categoryId];
                const p = poolById[expensePoolId(e, pools)];
                return (
                  <li key={e.id} className="flex items-center gap-1 border-b border-line last:border-b-0">
                    <button
                      type="button"
                      onClick={() => onEditExpense(e)}
                      aria-label={`Edit ${e.note || "expense"}`}
                      className="flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left transition active:opacity-70"
                    >
                      <span className={`size-2.5 shrink-0 rounded-full ${c?.color ?? "bg-line"}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium text-ink">{e.note || c?.name || "Expense"}</span>
                        <span className="block truncate text-xs text-muted">
                          {fmtDay(e.date)} · {c?.name ?? "Uncategorized"}
                          {p && p.id !== mainId && <> · {p.label}</>}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-ink">−{show(e.amount)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(e)}
                      aria-label={`Delete ${e.note || "expense"} and refund ${money(e.amount)}`}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-canvas active:scale-90"
                    >
                      <X className="size-4" strokeWidth={2.2} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {inCycle.length > 4 && (
            <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-2 h-9 w-full rounded-full text-[13px] font-semibold text-royal-ink">
              {showAll ? "Show less" : `Show all ${inCycle.length}`}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
