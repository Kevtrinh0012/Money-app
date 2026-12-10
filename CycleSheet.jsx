import { useState } from "react";
import { CalendarRange, ChevronRight } from "lucide-react";
import Sheet, { Field, inputCls, primaryBtn } from "./Sheet.jsx";
import { MAX_PERIOD, MIN_PERIOD, activeCycle, addDays, daysBetween, fmtLeft, fmtRange, todayISO } from "../cycle.js";

const dayOk = (v) => /^\d{1,2}$/.test(String(v).trim()) && +v >= 1 && +v <= 31;

/** Compact active-cycle indicator shown beside the budget header. */
export function CyclePill({ win, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Budget cycle ${fmtRange(win)}, ${fmtLeft(win)}. Change cycle`}
      className="flex min-w-0 items-center gap-1.5 rounded-full bg-sky py-1.5 pl-2.5 pr-2 text-xs font-semibold text-royal-ink transition active:scale-95"
    >
      <CalendarRange className="size-3.5 shrink-0" strokeWidth={2.2} />
      <span className="truncate">Cycle: {fmtRange(win)}</span>
      <span className="shrink-0 rounded-full bg-surface/70 px-1.5 py-0.5 text-[10px] font-bold">{win.daysLeft <= 1 ? "Last day" : `${win.daysLeft}d left`}</span>
      <ChevronRight className="size-3.5 shrink-0 opacity-70" strokeWidth={2.4} />
    </button>
  );
}

/** Thin banner with the active window and how much of it has elapsed. */
export function CycleBanner({ win }) {
  return (
    <div className="rounded-2xl bg-canvas px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <span className="font-semibold text-ink">
          {win.mode === "biweekly" ? "Bi-Weekly" : win.mode === "paycheck" ? "Paycheck" : "Monthly"} · {fmtRange(win)}
        </span>
        <span className="shrink-0 text-muted">
          Day {Math.min(win.elapsed, win.total)} of {win.total} · {fmtLeft(win)}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <span className="block h-full rounded-full bg-royal transition-all duration-700" style={{ width: `${win.progress * 100}%` }} />
      </div>
    </div>
  );
}

const MODES = [
  { id: "monthly", label: "Monthly", hint: "1st to end of month" },
  { id: "biweekly", label: "Bi-Weekly", hint: "Custom pay periods" },
  { id: "paycheck", label: "Paychecks", hint: "Each paycheck you log starts a new budget" },
];

export default function CycleSheet({ open, cycle, paycheckDates = [], onClose, onSave }) {
  const [draft, setDraft] = useState(null);
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) {
      const win = activeCycle({ ...cycle, mode: "biweekly" });
      setDraft({ mode: cycle.mode, start: win.start, end: win.end, p1: String(cycle.paydays?.[0] ?? 5), p2: String(cycle.paydays?.[1] ?? 15) });
    }
  }
  const d = draft ?? { mode: "monthly", start: todayISO(), end: addDays(todayISO(), 13), p1: "5", p2: "15" };
  const length = daysBetween(d.start, d.end) + 1;
  const validRange = d.start && d.end && length >= MIN_PERIOD && length <= MAX_PERIOD;
  const validPay = dayOk(d.p1) && (String(d.p2).trim() === "" || dayOk(d.p2));
  const paydayList = [+d.p1, ...(String(d.p2).trim() === "" ? [] : [+d.p2])];
  const valid = d.mode === "monthly" || (d.mode === "biweekly" && validRange) || (d.mode === "paycheck" && validPay);
  const preview = valid
    ? d.mode === "monthly"
      ? activeCycle({ mode: "monthly" })
      : d.mode === "paycheck"
        ? activeCycle({ mode: "paycheck", paydays: paydayList }, todayISO(), paycheckDates)
        : activeCycle({ mode: "biweekly", anchor: d.start, length })
    : null;
  const set = (k) => (v) =>
    setDraft((x) => {
      const next = { ...x, [k]: v };
      // Moving the start keeps the period length so the end follows along.
      if (k === "start" && x.start && x.end && v) next.end = addDays(v, Math.max(0, daysBetween(x.start, x.end)));
      return next;
    });

  return (
    <Sheet open={open} onClose={onClose} title="Budget cycle" subtitle="Spending is tracked inside the active window">
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          if (d.mode === "monthly") onSave({ ...cycle, mode: "monthly" });
          else if (d.mode === "paycheck") onSave({ ...cycle, mode: "paycheck", paydays: paydayList });
          else onSave({ ...cycle, mode: "biweekly", anchor: d.start, length });
        }}
      >
        <div className="grid grid-cols-3 gap-1 rounded-full bg-canvas p-1" role="radiogroup" aria-label="Cycle type">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={d.mode === m.id}
              onClick={() => set("mode")(m.id)}
              className={`h-10 rounded-full text-sm font-semibold transition ${d.mode === m.id ? "glow bg-solid text-on-solid" : "text-muted"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-center text-xs text-muted">{MODES.find((m) => m.id === d.mode).hint}</p>

        {d.mode === "biweekly" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Pay period starts">
                <input type="date" value={d.start} onChange={(e) => set("start")(e.target.value)} className={`${inputCls} px-3`} />
              </Field>
              <Field label="Pay period ends">
                <input type="date" value={d.end} min={d.start} onChange={(e) => set("end")(e.target.value)} className={`${inputCls} px-3`} />
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              {[7, 14, 15].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setDraft((x) => ({ ...x, end: addDays(x.start, n - 1) }))}
                  className={`h-8 rounded-full border px-3 text-xs font-semibold transition active:scale-95 ${length === n ? "border-solid bg-solid text-on-solid" : "border-line text-ink"}`}
                >
                  {n} days
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">
              {validRange
                ? `${length}-day periods repeat back-to-back from this range.`
                : `Pick a range between ${MIN_PERIOD} and ${MAX_PERIOD} days.`}
            </p>
          </>
        )}

        {d.mode === "paycheck" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="First payday (day of month)">
                <input inputMode="numeric" value={d.p1} onChange={(e) => set("p1")(e.target.value.replace(/\D/g, "").slice(0, 2))} className={`${inputCls} px-3`} />
              </Field>
              <Field label="Second payday">
                <input inputMode="numeric" value={d.p2} placeholder="optional" onChange={(e) => set("p2")(e.target.value.replace(/\D/g, "").slice(0, 2))} className={`${inputCls} px-3`} />
              </Field>
            </div>
            <p className="text-xs text-muted">
              {validPay ? "Log each paycheck on the Paychecks tab. A late paycheck just starts its budget on the day you log it." : "Enter a day between 1 and 31."}
            </p>
          </>
        )}

        {preview && <CycleBanner win={preview} />}

        <button type="submit" disabled={!valid} className={primaryBtn}>
          Save cycle
        </button>
      </form>
    </Sheet>
  );
}
