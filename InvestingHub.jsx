import { useMemo, useRef, useState } from "react";
import { Hand, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { masked, money } from "../format.js";
import { fmtPct, pctOf } from "../budget.js";
import { ASSET_TYPES } from "../data.js";
import { HoldBar, useHold } from "../useHold.jsx";
import { TIMEFRAMES, allocation, pointLabel, series, summarize } from "../portfolio.js";

const TF_WORDS = { "1D": "today", "1W": "past week", "1M": "past month", "1Y": "past year", ALL: "all time" };
const signed = (n, fmt) => `${n >= 0 ? "+" : "−"}${fmt(Math.abs(n))}`;
const typeOf = (id) => ASSET_TYPES.find((t) => t.id === id) ?? ASSET_TYPES[0];

function ChangeBadge({ pct, onDark }) {
  const up = pct >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  const cls = onDark
    ? up ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"
    : up ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300" : "bg-rose-50 text-rose-500 dark:bg-rose-400/15 dark:text-rose-300";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${cls}`}>
      <Icon className="size-3.5" strokeWidth={2.4} />
      {signed(pct, (n) => `${n.toFixed(2)}%`)}
    </span>
  );
}

function PerformanceChart({ summary, hidden }) {
  const [tf, setTf] = useState("1M");
  const [hover, setHover] = useState(null);
  const box = useRef(null);
  const pts = useMemo(() => series(tf, summary), [tf, summary]);
  const vals = pts.map((p) => p.v);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * 100, 38 - ((p.v - min) / span) * 34]);
  const line = xy.map(([x, y]) => `${x},${y}`).join(" ");
  const first = vals[0];
  const last = vals[vals.length - 1];
  const delta = last - first;
  const up = delta >= 0;
  const stroke = up ? "#6EE7B7" : "#FDA4AF";
  const shown = hover == null ? null : pts[hover];

  const scrub = (e) => {
    const r = box.current.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setHover(Math.round(t * (pts.length - 1)));
  };

  return (
    <div className="mt-5">
      <div className="flex min-h-[34px] items-end justify-between gap-2 text-[13px]" aria-live="polite">
        {shown ? (
          <>
            <span className="font-semibold text-white">{hidden ? masked(6) : money(shown.v)}</span>
            <span className="text-white/55">{pointLabel(tf, shown.at)}</span>
          </>
        ) : (
          <>
            <span className={`font-semibold ${up ? "text-emerald-300" : "text-rose-300"}`}>
              {hidden ? masked() : signed(delta, money)} ({signed(first > 0 ? (delta / first) * 100 : 0, (n) => `${n.toFixed(2)}%`)})
            </span>
            <span className="text-white/55">{TF_WORDS[tf]}</span>
          </>
        )}
      </div>

      <div
        ref={box}
        className="relative mt-2 h-24 touch-pan-y select-none"
        onPointerDown={scrub}
        onPointerMove={scrub}
        onPointerLeave={() => setHover(null)}
        onPointerUp={(e) => e.pointerType !== "mouse" && setHover(null)}
        onPointerCancel={() => setHover(null)}
        role="img"
        aria-label={`Portfolio performance, ${TF_WORDS[tf]}: from ${money(first)} to ${money(last)}`}
      >
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="perf-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
              <stop offset="100%" stopColor={stroke} stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points={`0,40 ${line} 100,40`} fill="url(#perf-fill)" />
          <polyline points={line} fill="none" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {hover != null && <line x1={xy[hover][0]} x2={xy[hover][0]} y1="0" y2="40" stroke="white" strokeOpacity="0.3" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
        </svg>
        {hover != null && (
          <span
            className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
            style={{ left: `${xy[hover][0]}%`, top: `${(xy[hover][1] / 40) * 100}%`, background: stroke }}
          />
        )}
      </div>

      <div className="mt-3 grid grid-cols-5 gap-1 rounded-full bg-white/10 p-1" role="tablist" aria-label="Timeframe">
        {TIMEFRAMES.map((t) => {
          const on = t.id === tf;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => {
                setTf(t.id);
                setHover(null);
              }}
              className={`h-8 rounded-full text-xs font-bold transition active:scale-95 ${on ? "bg-white text-[#0E0F12] shadow-[0_2px_8px_rgba(0,0,0,0.25)]" : "text-white/55 hover:text-white"}`}
            >
              {t.id}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function HoldingRow({ h, total, base, hidden, last, onEdit }) {
  const { holding, handlers } = useHold(() => onEdit(h));
  const t = typeOf(h.type);
  return (
    <div
      {...handlers}
      role="button"
      tabIndex={0}
      aria-label={`${h.ticker}, ${money(h.value)}. Hold or press Enter to edit.`}
      className={`relative flex cursor-pointer select-none items-center gap-3 px-4 py-3.5 outline-none transition [-webkit-touch-callout:none] focus-visible:bg-canvas active:bg-canvas ${last ? "" : "border-b border-line"} ${holding ? "scale-[0.98] duration-500" : "duration-200"}`}
    >
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-night text-[11px] font-bold tracking-tight text-white">
        <span className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-surface ${t.color === "bg-white" ? "bg-ink" : t.color}`} aria-hidden="true" />
        {h.ticker.slice(0, 4)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-ink">
          {h.ticker} {h.name && <span className="font-normal text-muted">· {h.name}</span>}
        </span>
        <span className="block truncate text-xs text-muted">
          {t.label} · {total > 0 ? fmtPct((h.value / total) * 100) : "—"} of portfolio{base > 0 ? ` · ${fmtPct(pctOf(h.value, base))} of Main` : ""}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-[15px] font-semibold text-ink">{hidden ? masked() : money(h.value)}</span>
        <ChangeBadge pct={h.change || 0} />
      </span>
      <HoldBar holding={holding} />
    </div>
  );
}

export default function InvestingHub({ holdings, base, hidden, onAdd, onEdit, onEditMetrics }) {
  const summary = useMemo(() => summarize(holdings), [holdings]);
  const alloc = allocation(holdings, ASSET_TYPES);
  const metrics = useHold(() => onEditMetrics());
  const show = (n) => (hidden ? masked() : money(n));
  const plUp = summary.pl >= 0;

  return (
    <section className="animate-rise">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight text-ink">Investing</h2>
          <p className="truncate text-[13px] text-muted">
            {holdings.length} {holdings.length === 1 ? "holding" : "holdings"} · {base > 0 ? `${fmtPct(pctOf(summary.value, base))} of Main Account` : "Portfolio"}
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="glow flex h-10 shrink-0 items-center gap-1 rounded-full bg-solid pl-3 pr-4 text-[13px] font-semibold text-on-solid transition hover:opacity-90 active:scale-95"
        >
          <Plus className="size-4" strokeWidth={2.4} /> Add Investment
        </button>
      </div>

      <div className="glow-soft rounded-3xl bg-night p-5 text-white dark:bg-linear-to-br dark:from-surface dark:to-[#1A2550]">
        {/* Portfolio metrics — hold to edit */}
        <div
          {...metrics.handlers}
          role="button"
          tabIndex={0}
          aria-label={`Total invested value ${money(summary.value)}. Hold or press Enter to edit portfolio metrics.`}
          className={`relative -m-2 cursor-pointer select-none rounded-2xl p-2 pb-4 outline-none transition [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-white/40 ${metrics.holding ? "scale-[0.98] duration-500" : "duration-200"}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-white/55">Total invested value</p>
              <p className="mt-1 truncate text-[32px] font-extrabold leading-none tracking-tight">{hidden ? masked(6) : money(summary.value)}</p>
            </div>
            <ChangeBadge pct={summary.dayPct} onDark />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
            <div className="rounded-2xl bg-white/[0.07] px-3 py-2.5">
              <p className="text-white/55">Profit / Loss</p>
              <p className={`mt-0.5 font-bold ${plUp ? "text-emerald-300" : "text-rose-300"}`}>
                {hidden ? masked() : signed(summary.pl, money)}
                <span className="ml-1 font-semibold opacity-80">({signed(summary.plPct, (n) => `${n.toFixed(1)}%`)})</span>
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.07] px-3 py-2.5">
              <p className="text-white/55">Invested</p>
              <p className="mt-0.5 font-bold text-white">{show(summary.cost)}</p>
            </div>
          </div>
          <HoldBar holding={metrics.holding} className="bg-white/10" fill="bg-white/80" />
        </div>

        <PerformanceChart summary={summary} hidden={hidden} />

        {/* Asset allocation */}
        <p className="mt-5 text-sm text-white/55">Asset allocation</p>
        <div className="mt-2 flex h-2 gap-1 overflow-hidden rounded-full">
          {alloc.length ? (
            alloc.map((a) => <span key={a.id} className={`${a.color} rounded-full transition-[width] duration-700`} style={{ width: `${a.pct}%` }} />)
          ) : (
            <span className="w-full rounded-full bg-white/10" />
          )}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
          {alloc.map((a) => (
            <li key={a.id} className="flex items-center gap-1.5 text-white/60">
              <span className={`size-2 rounded-full ${a.color}`} />
              {a.plural} <span className="font-semibold text-white">{Math.round(a.pct)}%</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Holdings */}
      <div className="mb-3 mt-6 flex items-end justify-between">
        <h3 className="text-base font-bold tracking-tight text-ink">Holdings</h3>
        <span className="text-xs text-muted">Daily change</span>
      </div>
      <div className="elevate overflow-hidden rounded-3xl bg-surface shadow-[0_1px_2px_rgba(14,15,18,0.04)]">
        {holdings.length === 0 && <p className="p-6 text-center text-sm text-muted">No holdings yet. Tap “Add Investment” to add one.</p>}
        {holdings.map((h, i) => (
          <HoldingRow key={h.id} h={h} total={summary.value} base={base} hidden={hidden} last={i === holdings.length - 1} onEdit={onEdit} />
        ))}
      </div>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs font-medium text-muted">
        <Hand className="size-3.5" strokeWidth={2} /> Hold a holding or portfolio metric to edit it
      </p>
    </section>
  );
}
