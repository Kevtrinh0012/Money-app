import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Eye, EyeOff, Minus, Plus } from "lucide-react";
import { masked, money, splitMoney } from "../format.js";

export default function BalanceCard({ pools, activeId, mainId, cycleSpent = 0, poolSpent = {}, onSelect, hidden, onToggleHidden, onAddMoney, onLogExpense }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const pool = pools.find((p) => p.id === activeId);
  const { whole, cents } = splitMoney(pool.balance);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !wrapRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <section className="elevate animate-rise rounded-3xl bg-surface p-5 shadow-[0_1px_2px_rgba(14,15,18,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div ref={wrapRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-haspopup="listbox"
            aria-expanded={open}
            className="flex items-center gap-2 rounded-full bg-canvas py-1.5 pl-2.5 pr-2 text-[13px] font-semibold text-ink transition hover:bg-line active:scale-[0.97]"
          >
            <span className={`size-2 rounded-full ${pool.dot}`} />
            {pool.label}
            <ChevronDown className={`size-4 text-muted transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
          </button>

          <div
            role="listbox"
            aria-label="Budget pools"
            className={`absolute left-0 top-full z-30 mt-2 w-60 origin-top-left rounded-3xl border border-line bg-surface p-1.5 shadow-[0_18px_40px_-12px_rgba(14,15,18,0.25)] transition duration-200 ${
              open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"
            }`}
          >
            {pools.map((p) => {
              const selected = p.id === activeId;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  tabIndex={open ? 0 : -1}
                  onClick={() => {
                    onSelect(p.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                    selected ? "bg-canvas" : "hover:bg-canvas/70"
                  }`}
                >
                  <span className={`size-2.5 shrink-0 rounded-full ${p.dot}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{p.label}</span>
                    <span className="block text-xs text-muted">{hidden ? masked() : splitMoney(p.balance).whole}</span>
                  </span>
                  {selected && <Check className="size-4 text-ink" strokeWidth={2.4} />}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleHidden}
          aria-label={hidden ? "Show balance" : "Hide balance"}
          aria-pressed={hidden}
          className="grid size-10 place-items-center rounded-full text-ink transition hover:bg-canvas active:scale-90"
        >
          {hidden ? <EyeOff className="size-5" strokeWidth={1.8} /> : <Eye className="size-5" strokeWidth={1.8} />}
        </button>
      </div>

      <p className="mt-4 text-sm text-muted">Your balance</p>
      <div key={`${pool.id}-${hidden}-${pool.balance}`} className="animate-digits mt-1 flex items-baseline" aria-live="polite">
        {hidden ? (
          <span className="text-[40px] font-extrabold leading-none tracking-tight text-ink">{masked(6)}</span>
        ) : (
          <>
            <span className="text-[40px] font-extrabold leading-none tracking-tight text-ink">{whole}</span>
            {cents && <span className="text-2xl font-bold text-ink/35">.{cents}</span>}
          </>
        )}
      </div>
      <p className="mt-1.5 text-[13px] text-muted">
        {pool.id === mainId && cycleSpent > 0 ? (
          <>
            <span className="font-semibold text-rose-500">−{hidden ? masked() : money(cycleSpent)}</span> spent this cycle · baseline for % pools
          </>
        ) : pool.id !== mainId && poolSpent[pool.id] > 0 ? (
          <>
            <span className="font-semibold text-rose-500">−{hidden ? masked() : money(poolSpent[pool.id])}</span> spent from this pool this cycle
          </>
        ) : (
          pool.note
        )}
      </p>

      <div className="mt-4 flex gap-1.5" aria-hidden="true">
        {pools.map((p) => (
          <span
            key={p.id}
            className={`h-1 rounded-full transition-all duration-500 ${p.id === activeId ? "w-6 bg-ink" : "w-1.5 bg-line"}`}
          />
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onAddMoney}
          className="glow flex h-14 items-center justify-center gap-2 rounded-full bg-solid text-[15px] font-semibold text-on-solid transition hover:opacity-90 active:scale-[0.98]"
        >
          <Plus className="size-5 shrink-0" strokeWidth={2.2} />
          Add money
        </button>
        <button
          type="button"
          onClick={onLogExpense}
          className="flex h-14 items-center justify-center gap-2 rounded-full bg-canvas text-[15px] font-semibold text-ink transition hover:bg-line active:scale-[0.98]"
        >
          <Minus className="size-5 shrink-0" strokeWidth={2.2} />
          Expense
        </button>
      </div>
    </section>
  );
}
