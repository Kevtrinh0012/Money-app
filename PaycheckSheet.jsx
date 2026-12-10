import { useState } from "react";
import { Trash2 } from "lucide-react";
import Sheet, { Field, cleanAmount, inputCls, primaryBtn } from "./Sheet.jsx";
import Switch from "./Switch.jsx";
import { money, sym } from "../format.js";
import { todayISO } from "../cycle.js";
import { suggestPlan } from "../paychecks.js";
import { uid } from "../store.js";

const r2 = (n) => Math.round(n * 100) / 100;
const textify = (plan) => Object.fromEntries(Object.entries(plan).map(([k, v]) => [k, v ? String(v) : ""]));

/**
 * Logs or edits a paycheck. Saving snapshots a budget for it: one dollar amount per expense category,
 * pre-filled from your category split and fully editable.
 */
export default function PaycheckSheet({ open, paycheck, rawCategories, categories, onClose, onSave, onDelete }) {
  const cats = categories.filter((c) => c.type === "expense");
  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState("");
  const [plan, setPlan] = useState({});
  const [touched, setTouched] = useState(false);
  const [addToMain, setAddToMain] = useState(false);
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) {
      if (paycheck) {
        setDate(paycheck.date);
        setAmount(String(paycheck.amount));
        setPlan(textify(paycheck.plan ?? {}));
        setTouched(true);
        setAddToMain(!!paycheck.addedToMain);
      } else {
        setDate(todayISO());
        setAmount("");
        setPlan({});
        setTouched(false);
        setAddToMain(false);
      }
    }
  }

  const value = parseFloat(amount);
  const okAmount = Number.isFinite(value) && value > 0 && value < 1_000_000;
  const parsed = Object.fromEntries(cats.map((c) => [c.id, r2(Math.max(0, parseFloat(plan[c.id]) || 0))]));
  const assigned = r2(Object.values(parsed).reduce((s, v) => s + v, 0));
  const diff = okAmount ? r2(value - assigned) : 0;
  const valid = okAmount && !!date;

  const onAmount = (text) => {
    setAmount(text);
    const v = parseFloat(text);
    if (!touched && Number.isFinite(v) && v > 0) setPlan(textify(suggestPlan(rawCategories, v)));
    if (!touched && !(v > 0)) setPlan({});
  };
  const resetPlan = () => {
    setTouched(false);
    setPlan(okAmount ? textify(suggestPlan(rawCategories, value)) : {});
  };

  return (
    <Sheet open={open} onClose={onClose} title={paycheck ? "Edit paycheck" : "Log paycheck"} subtitle="Every paycheck gets its own budget">
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          const clean = Object.fromEntries(Object.entries(parsed).filter(([, v]) => v > 0));
          onSave(
            {
              id: paycheck?.id ?? uid(),
              date,
              amount: r2(value),
              plan: clean,
              createdAt: paycheck?.createdAt ?? new Date().toISOString(),
              addedToMain: addToMain,
            },
            paycheck ?? null
          );
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date it arrived">
            <input type="date" aria-label="Paycheck date" value={date} onChange={(e) => setDate(e.target.value)} className={`${inputCls} px-3`} />
          </Field>
          <Field label="Take-home">
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">{sym()}</span>
              <input
                inputMode="decimal"
                aria-label="Take-home amount"
                value={amount}
                onChange={(e) => onAmount(cleanAmount(e.target.value))}
                placeholder="0.00"
                autoFocus={!paycheck}
                className={`${inputCls} pl-9`}
              />
            </div>
          </Field>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <span className="text-[13px] font-semibold text-muted">This paycheck's budget</span>
            <button type="button" onClick={resetPlan} className="text-[13px] font-semibold text-royal-ink">
              Reset to my split
            </button>
          </div>
          {cats.length === 0 ? (
            <p className="rounded-2xl bg-canvas px-3.5 py-3 text-center text-[13px] text-muted">Add expense categories in Account first.</p>
          ) : (
            <ul className="divide-y divide-line rounded-2xl border border-line">
              {cats.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-3 py-2">
                  <span className={`size-2.5 shrink-0 rounded-full ${c.color}`} />
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">{c.name}</span>
                  <div className="relative w-28 shrink-0">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">{sym()}</span>
                    <input
                      inputMode="decimal"
                      aria-label={`${c.name} budget`}
                      value={plan[c.id] ?? ""}
                      onChange={(e) => {
                        setTouched(true);
                        setPlan((p) => ({ ...p, [c.id]: cleanAmount(e.target.value) }));
                      }}
                      placeholder="0"
                      className="h-10 w-full rounded-xl border border-line bg-canvas pl-7 pr-2.5 text-right text-sm font-semibold text-ink outline-none focus:border-royal"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className={`mt-2 text-[13px] ${okAmount && diff < 0 ? "font-semibold text-rose-500" : "text-muted"}`}>
            {!okAmount
              ? "Enter the take-home amount to see the split."
              : diff === 0
                ? `All ${money(value)} is assigned.`
                : diff > 0
                  ? `${money(diff)} left unassigned.`
                  : `${money(-diff)} more than this paycheck.`}
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl bg-canvas px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">Add to Main Account</p>
            <p className="text-xs text-muted">Leave off if you add money yourself on Home.</p>
          </div>
          <Switch checked={addToMain} onChange={setAddToMain} label="Add to Main Account balance" />
        </div>

        <button type="submit" disabled={!valid} className={primaryBtn}>
          {paycheck ? "Save changes" : "Log paycheck"}
        </button>
        {paycheck && (
          <button
            type="button"
            onClick={() => onDelete(paycheck)}
            className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-rose-500 transition active:scale-[0.98]"
          >
            <Trash2 className="size-4" strokeWidth={2} />
            Delete paycheck
          </button>
        )}
      </form>
    </Sheet>
  );
}
