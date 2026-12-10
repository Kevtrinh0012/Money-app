import { useState } from "react";
import { ChevronDown, Minus, Trash2 } from "lucide-react";
import Sheet, { Field, cleanAmount, inputCls, primaryBtn } from "./Sheet.jsx";
import { masked, money, sym } from "../format.js";
import { fmtDay, inWindow, todayISO } from "../cycle.js";
import { applyExpense, expensePoolId, resolvePools } from "../budget.js";
import { uid } from "../store.js";

const QUICK = [10, 25, 50, 100];
const r2 = (n) => Math.round(n * 100) / 100;

/**
 * Logs or edits an expense. Saving deducts the amount from the Main Account baseline and from
 * the chosen "Deduct from Pool"; editing refunds the original amount first.
 */
export default function ExpenseSheet({ open, expense, categories, pools, rawPools, mainId, defaultPoolId, win, hidden, onClose, onSave, onDelete }) {
  const cats = categories.filter((c) => c.type === "expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState(cats[0]?.id ?? "");
  const [poolId, setPoolId] = useState(mainId);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayISO());
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open && expense) {
      setAmount(String(expense.amount));
      setNote(expense.note ?? "");
      setDate(expense.date);
      setCategoryId(expense.categoryId ?? "");
      setPoolId(expensePoolId(expense, pools));
    } else if (open) {
      setAmount("");
      setNote("");
      setDate(todayISO());
      setPoolId(pools.some((p) => p.id === defaultPoolId) ? defaultPoolId : mainId);
      if (!cats.some((c) => c.id === categoryId)) setCategoryId(cats[0]?.id ?? "");
    }
  }

  const value = parseFloat(amount);
  const valid = Number.isFinite(value) && value > 0 && value < 1_000_000 && !!date && pools.some((p) => p.id === poolId);
  const outside = win && date && !inWindow(date, win);

  // Preview exactly what saving does: refund the original (when editing), then deduct the new amount.
  let before = rawPools;
  if (expense) before = applyExpense(before, { ...expense, poolId: expensePoolId(expense, rawPools) }, +1);
  const after = valid ? applyExpense(before, { amount: r2(value), poolId }, -1) : before;
  const beforeR = resolvePools(before);
  const afterR = resolvePools(after);
  const bal = (list, id) => list.find((p) => p.id === id)?.balance ?? 0;
  const show = (n) => (hidden ? masked() : money(n));
  const selected = pools.find((p) => p.id === poolId);
  const fromMain = poolId === mainId;
  const preview = [
    { id: mainId, label: "Main Account" },
    ...(!fromMain && selected ? [{ id: poolId, label: selected.label }] : []),
  ];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={expense ? "Edit expense" : "Log expense"}
      subtitle={fromMain ? "Deducted from your Main Account" : `Deducted from Main Account & ${selected?.label ?? "pool"}`}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          onSave({
            id: expense?.id ?? uid(),
            amount: r2(value),
            categoryId: categoryId || null,
            poolId,
            note: note.trim(),
            date,
            createdAt: expense?.createdAt ?? new Date().toISOString(),
          });
        }}
      >
        <label className="mt-6 flex items-baseline justify-center gap-1 text-ink">
          <Minus className="size-6 self-center text-rose-500" strokeWidth={2.6} aria-hidden="true" />
          <span className="text-3xl font-bold text-ink/30">{sym()}</span>
          <input
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(cleanAmount(e.target.value))}
            aria-label="Expense amount"
            className="w-44 bg-transparent text-center text-5xl font-extrabold tracking-tight outline-none placeholder:text-ink/15"
          />
        </label>
        <div aria-live="polite" className="mx-auto mt-3 flex w-fit max-w-full flex-col items-center gap-1">
          {preview.map((p) => {
            const a = bal(afterR, p.id);
            return (
              <p key={p.id} className="max-w-full truncate rounded-full bg-canvas px-3 py-1.5 text-xs font-semibold text-muted">
                {p.label} {show(bal(beforeR, p.id))} → <span className={a < 0 ? "text-rose-500" : "text-ink"}>{show(a)}</span>
              </p>
            );
          })}
        </div>
        <div className="mt-5 grid grid-cols-4 gap-2">
          {QUICK.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setAmount(String(q))}
              className={`rounded-full border py-2.5 text-sm font-semibold transition active:scale-95 ${
                value === q ? "border-solid bg-solid text-on-solid" : "border-line text-ink hover:border-ink/30"
              }`}
            >
              {sym()}
              {q}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          <Field label="Deduct from Pool" hint={fromMain ? "Comes out of the Main Account only." : "Also comes out of the Main Account baseline."}>
            <span className="relative block">
              {selected && <span className={`pointer-events-none absolute left-4 top-1/2 size-2.5 -translate-y-1/2 rounded-full ${selected.dot}`} />}
              <select
                value={poolId}
                onChange={(e) => setPoolId(e.target.value)}
                className={`${inputCls} cursor-pointer appearance-none truncate pl-9 pr-10`}
              >
                {pools.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} · {hidden ? masked() : money(p.balance)}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
            </span>
          </Field>
          <div>
            <span className="mb-1.5 block text-[13px] font-semibold text-muted">Category</span>
            {cats.length ? (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
                {cats.map((c) => {
                  const on = c.id === categoryId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setCategoryId(c.id)}
                      className={`flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] font-semibold transition active:scale-95 ${
                        on ? "glow border-solid bg-solid text-on-solid" : "border-line text-ink"
                      }`}
                    >
                      <span className={`size-2 rounded-full ${c.color}`} />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-2xl bg-canvas px-3.5 py-2.5 text-[13px] text-muted">No expense categories yet — add one under Account.</p>
            )}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
            <Field label="Note">
              <input value={note} maxLength={40} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Groceries" className={inputCls} />
            </Field>
            <Field label="Date">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${inputCls} w-[9.5rem] px-3`} />
            </Field>
          </div>
          {outside && (
            <p className="rounded-2xl bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
              {fmtDay(date)} is outside the active cycle, so it won’t count toward this cycle’s spending.
            </p>
          )}
        </div>

        <button type="submit" disabled={!valid} className={`mt-6 ${primaryBtn}`}>
          {expense ? "Save changes" : "Log expense"}
        </button>
        {expense && (
          <button
            type="button"
            onClick={() => onDelete(expense)}
            className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-rose-500 transition active:scale-[0.98]"
          >
            <Trash2 className="size-4" strokeWidth={2.2} /> Delete & refund
          </button>
        )}
      </form>
    </Sheet>
  );
}
