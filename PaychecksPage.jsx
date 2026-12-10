import { useMemo, useState } from "react";
import { ChevronRight, Pencil, Plus } from "lucide-react";
import Sheet from "./Sheet.jsx";
import { fmtDay, fmtRange, todayISO } from "../cycle.js";
import { masked, money } from "../format.js";
import { fmtMonth, leftovers, monthOptions, monthReview, shiftMonth, sortPaychecks, summarize } from "../paychecks.js";

const card = "elevate rounded-3xl bg-surface p-5 shadow-[0_1px_2px_rgba(14,15,18,0.04)]";
const VIEWS = [
  { id: "paychecks", label: "Paychecks" },
  { id: "leftovers", label: "Leftovers" },
  { id: "month", label: "Month" },
];

function Empty({ children }) {
  return <p className="rounded-2xl bg-canvas px-3.5 py-4 text-center text-[13px] text-muted">{children}</p>;
}

/** One category line: dot, name, "spent / budget", a progress bar and (optionally) what's left. */
function CategoryBar({ c, spent, budget, show, withLeft = false }) {
  const over = budget > 0 ? spent > budget : spent > 0;
  const pct = budget > 0 ? Math.min(100, (spent / budget) * 100) : spent > 0 ? 100 : 0;
  const left = Math.round((budget - spent) * 100) / 100;
  return (
    <li>
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
          <span className={`size-2 shrink-0 rounded-full ${c.color}`} />
          <span className="truncate">{c.name}</span>
        </span>
        <span className={`shrink-0 font-medium ${over ? "text-rose-500" : "text-muted"}`}>
          {show(spent)} / {show(budget)}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
        <span className={`block h-full rounded-full transition-all duration-700 ${over ? "bg-rose-500" : c.color}`} style={{ width: `${pct}%` }} />
      </div>
      {withLeft && (
        <p className={`mt-1 text-right text-[11px] font-semibold ${left < 0 ? "text-rose-500" : "text-emerald-500"}`}>
          {left < 0 ? `${show(-left)} over` : `${show(left)} left`}
        </p>
      )}
    </li>
  );
}

function PaycheckRow({ it, show, onOpen, spendingOnly = false }) {
  const { pc, open, spentTotal } = it;
  const leftTotal = spendingOnly ? it.leftSpending : it.leftTotal;
  return (
    <li className="border-b border-line last:border-b-0">
      <button type="button" onClick={() => onOpen(pc.id)} className="flex w-full items-center gap-3 py-3 text-left transition active:opacity-70">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[15px] font-semibold text-ink">
            {fmtDay(pc.date)}
            {open && <span className="rounded-full bg-sky px-2 py-0.5 text-[10px] font-bold text-royal-ink">Current</span>}
          </span>
          <span className="block truncate text-xs text-muted">
            {show(pc.amount)} · spent {show(spentTotal)}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className={`block text-sm font-semibold ${leftTotal < 0 ? "text-rose-500" : "text-ink"}`}>{show(leftTotal)}</span>
          <span className="block text-[11px] text-muted">left</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted" strokeWidth={2.2} />
      </button>
    </li>
  );
}

function PaycheckDetail({ list, id, onId, onEdit, ctx, show }) {
  const idx = list.findIndex((p) => p.id === id);
  const pc = list[idx];
  const open = !!pc;
  const s = pc ? summarize(pc, ctx) : null;
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
  const catById = Object.fromEntries(ctx.categories.map((c) => [c.id, c]));
  return (
    <Sheet
      open={open}
      onClose={() => onId(null)}
      title={pc ? `Paycheck · ${fmtDay(pc.date)}` : "Paycheck"}
      subtitle={s ? `${fmtRange(s.win)}${s.open ? " · current" : ""}` : ""}
    >
      {s && (
        <div className="mt-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <button type="button" disabled={!prev} onClick={() => onId(prev.id)} aria-label="Older paycheck" className="grid size-9 place-items-center rounded-full bg-canvas text-ink transition active:scale-90 disabled:opacity-30">
              <ChevronRight className="size-4 rotate-180" strokeWidth={2.4} />
            </button>
            <span className="text-xs font-semibold text-muted">
              {idx + 1} of {list.length}
            </span>
            <button type="button" disabled={!next} onClick={() => onId(next.id)} aria-label="Newer paycheck" className="grid size-9 place-items-center rounded-full bg-canvas text-ink transition active:scale-90 disabled:opacity-30">
              <ChevronRight className="size-4" strokeWidth={2.4} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              ["Take-home", show(pc.amount), "text-ink"],
              ["Spent", show(s.spentTotal), "text-ink"],
              [s.leftTotal < 0 ? "Over" : "Left", show(Math.abs(s.leftTotal)), s.leftTotal < 0 ? "text-rose-500" : "text-emerald-500"],
            ].map(([label, val, tone]) => (
              <div key={label} className="rounded-2xl bg-canvas px-2 py-3">
                <p className="text-[11px] font-semibold text-muted">{label}</p>
                <p className={`mt-0.5 truncate text-[15px] font-bold ${tone}`}>{val}</p>
              </div>
            ))}
          </div>

          <div>
            <p className="mb-3 text-sm font-semibold text-ink">Budget vs spent</p>
            {s.rows.length === 0 ? (
              <Empty>This paycheck has no budget yet. Tap Edit to set one.</Empty>
            ) : (
              <ul className="space-y-3">
                {s.rows.map((r) => (
                  <CategoryBar key={r.cat.id} c={r.cat} spent={r.spent} budget={r.budget} show={show} withLeft />
                ))}
              </ul>
            )}
            {s.unassigned !== 0 && (
              <p className="mt-3 text-xs text-muted">
                {s.unassigned > 0 ? `${show(s.unassigned)} of this paycheck wasn't assigned to a category.` : `Budget is ${show(-s.unassigned)} more than the paycheck.`}
              </p>
            )}
          </div>

          <div>
            <p className="mb-1 text-sm font-semibold text-ink">What you spent</p>
            {s.expenses.length === 0 ? (
              <Empty>Nothing logged during this paycheck.</Empty>
            ) : (
              <ul>
                {s.expenses.map((e) => {
                  const c = catById[e.categoryId];
                  return (
                    <li key={e.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
                      <span className={`size-2.5 shrink-0 rounded-full ${c?.color ?? "bg-line"}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium text-ink">{e.note || c?.name || "Expense"}</span>
                        <span className="block truncate text-xs text-muted">
                          {fmtDay(e.date)} · {c?.name ?? "Uncategorized"}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-ink">−{show(e.amount)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onId(null);
              onEdit(pc);
            }}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-canvas text-sm font-semibold text-ink transition active:scale-[0.98]"
          >
            <Pencil className="size-4" strokeWidth={2} />
            Edit this paycheck
          </button>
        </div>
      )}
    </Sheet>
  );
}

function PaychecksView({ L, show, onLog, onOpen }) {
  return (
    <div className="flex flex-col gap-6">
      <section className={`${card} animate-rise`}>
        <p className="text-sm text-muted">Each paycheck is its own budget, built from your categories. Log one when it lands.</p>
        <button
          type="button"
          onClick={onLog}
          className="glow mt-4 flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-solid text-[15px] font-semibold text-on-solid transition active:scale-[0.98]"
        >
          <Plus className="size-5" strokeWidth={2.4} /> Log paycheck
        </button>
      </section>
      <section className="animate-rise">
        <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">History</h2>
        {L.items.length === 0 ? (
          <Empty>No paychecks yet. Log your first one and it will show up here with what you spent from it.</Empty>
        ) : (
          <ul className={`${card} !py-2`}>
            {L.items.map((it) => (
              <PaycheckRow key={it.pc.id} it={it} show={show} onOpen={onOpen} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function LeftoversView({ L, show, onOpen }) {
  const max = Math.max(1, ...L.rows.map((r) => Math.abs(r.left)));
  const done = L.items.filter((i) => !i.open);
  const current = L.items.find((i) => i.open);
  return (
    <div className="flex flex-col gap-6">
      <section className={`${card} animate-rise`}>
        <p className="text-sm text-muted">Saved up from finished paychecks</p>
        <p className="mt-1 text-[34px] font-bold leading-none tracking-tight text-ink">{show(L.totalLeft)}</p>
        <p className="mt-3 rounded-2xl bg-canvas px-3.5 py-2.5 text-[13px] text-muted">
          {current ? (
            <>
              Plus <span className="font-semibold text-ink">{show(L.openLeft)}</span> not spent yet in your current paycheck. It joins this total when the next paycheck is logged.
            </>
          ) : (
            "Money you don't spend from a paycheck lands here when the next one starts."
          )}
        </p>
      </section>

      <section className="animate-rise">
        <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">By category</h2>
        {L.rows.length === 0 ? (
          <Empty>Nothing left over yet. Unspent budget from each finished paycheck will add up here.</Empty>
        ) : (
          <ul className={`${card} space-y-4`}>
            {L.rows.map((r) => (
              <li key={r.cat.id}>
                <div className="flex items-center justify-between gap-3 text-[14px]">
                  <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                    <span className={`size-2.5 shrink-0 rounded-full ${r.cat.color}`} />
                    <span className="truncate">{r.cat.name}</span>
                  </span>
                  <span className={`shrink-0 font-bold ${r.left < 0 ? "text-rose-500" : "text-ink"}`}>{show(r.left)}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
                  <span className={`block h-full rounded-full transition-all duration-700 ${r.left < 0 ? "bg-rose-500" : r.cat.color}`} style={{ width: `${Math.min(100, (Math.abs(r.left) / max) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {L.saveRows.length > 0 && (
        <section className="animate-rise">
          <h2 className="mb-1 text-lg font-bold tracking-tight text-ink">Saving not moved yet</h2>
          <p className="mb-3 text-[13px] text-muted">Budgeted for saving but not logged as moved. Log an expense in that category when you transfer it.</p>
          <ul className={`${card} space-y-3`}>
            {L.saveRows.map((r) => (
              <li key={r.cat.id} className="flex items-center justify-between gap-3 text-[14px]">
                <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                  <span className={`size-2.5 shrink-0 rounded-full ${r.cat.color}`} />
                  <span className="truncate">{r.cat.name}</span>
                </span>
                <span className={`shrink-0 font-bold ${r.left < 0 ? "text-rose-500" : "text-ink"}`}>{show(r.left)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="animate-rise">
        <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">Paycheck by paycheck</h2>
        {done.length === 0 ? (
          <Empty>Finished paychecks will be listed here with what was left from each.</Empty>
        ) : (
          <ul className={`${card} !py-2`}>
            {done.map((it) => (
              <PaycheckRow key={it.pc.id} it={it} show={show} onOpen={onOpen} spendingOnly />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function MonthView({ ctx, show, onOpen }) {
  const options = useMemo(() => monthOptions(ctx.paychecks, ctx.expenses, ctx.today), [ctx]);
  const [month, setMonth] = useState(options[options.length - 1]);
  const idx = Math.max(0, options.indexOf(month));
  const m = useMemo(() => monthReview(options[idx], ctx), [options, idx, ctx]);
  const empty = m.paychecks.length === 0 && m.spentTotal === 0;
  return (
    <div className="flex flex-col gap-6">
      <section className="animate-rise">
        <div className="flex items-center justify-between gap-2">
          <button type="button" disabled={idx === 0} onClick={() => setMonth(options[idx - 1])} aria-label="Previous month" className="grid size-10 place-items-center rounded-full bg-surface text-ink transition active:scale-90 disabled:opacity-30">
            <ChevronRight className="size-4 rotate-180" strokeWidth={2.4} />
          </button>
          <h2 className="text-lg font-bold tracking-tight text-ink">{fmtMonth(options[idx])}</h2>
          <button type="button" disabled={idx >= options.length - 1} onClick={() => setMonth(options[idx + 1])} aria-label="Next month" className="grid size-10 place-items-center rounded-full bg-surface text-ink transition active:scale-90 disabled:opacity-30">
            <ChevronRight className="size-4" strokeWidth={2.4} />
          </button>
        </div>
      </section>

      {empty ? (
        <Empty>No paychecks or spending in {fmtMonth(options[idx])}.</Empty>
      ) : (
        <>
          <section className={`${card} animate-rise`}>
            <div className="grid grid-cols-3 divide-x divide-line text-center">
              {[
                ["Take-home", show(m.income)],
                ["Spent", show(m.spentTotal)],
                ["Kept", show(m.kept)],
              ].map(([label, val]) => (
                <div key={label} className="px-2">
                  <p className="text-xs text-muted">{label}</p>
                  <p className="mt-1 truncate text-[17px] font-bold tracking-tight text-ink">{val}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-2xl bg-canvas px-3.5 py-2.5 text-[13px] text-muted">
              You kept <span className="font-semibold text-ink">{show(m.kept)}</span> from this month's spending money. It rolls forward in Leftovers.
              {m.income > 0 && (
                <>
                  {" "}You put <span className="font-semibold text-ink">{show(m.savedPlan)}</span> toward saving and investing, {Math.round(m.savingRate * 100)}% of take-home.
                </>
              )}
            </p>
          </section>

          {m.spendRows.length > 0 && (
            <section className="animate-rise">
              <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">Where the spending money went</h2>
              <ul className={`${card} space-y-3`}>
                {m.spendRows.map((r) => (
                  <CategoryBar key={r.cat.id} c={r.cat} spent={r.spent} budget={r.budget} show={show} withLeft />
                ))}
              </ul>
            </section>
          )}

          {m.saveRows.length > 0 && (
            <section className="animate-rise">
              <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">Saving & investing</h2>
              <ul className={`${card} space-y-3`}>
                {m.saveRows.map((r) => (
                  <CategoryBar key={r.cat.id} c={r.cat} spent={r.spent} budget={r.budget} show={show} withLeft />
                ))}
              </ul>
            </section>
          )}

          {m.paychecks.length > 0 && (
            <section className="animate-rise">
              <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">Paychecks this month</h2>
              <ul className={`${card} !py-2`}>
                {m.paychecks.map((it) => (
                  <PaycheckRow key={it.pc.id} it={it} show={show} onOpen={onOpen} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/** Paychecks tab: history of every paycheck, what rolled over, and a month-end review. */
export default function PaychecksPage({ paychecks, categories, expenses, paydays, hidden, onLog, onEdit }) {
  const [view, setView] = useState("paychecks");
  const [detailId, setDetailId] = useState(null);
  const show = (n) => (hidden ? masked() : money(n));
  const sorted = useMemo(() => sortPaychecks(paychecks), [paychecks]);
  const ctx = useMemo(() => ({ paychecks: sorted, expenses, categories, paydays, today: todayISO() }), [sorted, expenses, categories, paydays]);
  const L = useMemo(() => leftovers(ctx), [ctx]);
  return (
    <>
      <div className="grid grid-cols-3 gap-1 rounded-full bg-surface p-1 shadow-[0_1px_2px_rgba(14,15,18,0.04)] elevate" role="tablist" aria-label="Paychecks view">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={view === v.id}
            onClick={() => setView(v.id)}
            className={`h-10 rounded-full text-[13px] font-semibold transition ${view === v.id ? "glow bg-solid text-on-solid" : "text-muted"}`}
          >
            {v.label}
          </button>
        ))}
      </div>
      <div key={view}>
        {view === "paychecks" && <PaychecksView L={L} show={show} onLog={onLog} onOpen={setDetailId} />}
        {view === "leftovers" && <LeftoversView L={L} show={show} onOpen={setDetailId} />}
        {view === "month" && <MonthView ctx={ctx} show={show} onOpen={setDetailId} />}
      </div>
      <PaycheckDetail list={sorted} id={detailId} onId={setDetailId} onEdit={onEdit} ctx={ctx} show={show} />
    </>
  );
}
