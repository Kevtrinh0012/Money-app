import { useState } from "react";
import { Trash2 } from "lucide-react";
import Sheet, { Field, cleanAmount, inputCls, primaryBtn } from "./Sheet.jsx";
import { Select } from "./AddSubscriptionSheet.jsx";
import { money, sym } from "../format.js";
import { uid } from "../store.js";

function MoneyInput({ value, onChange, label, placeholder = "0.00", autoFocus }) {
  return (
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">{sym()}</span>
      <input
        inputMode="decimal"
        aria-label={label}
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(cleanAmount(e.target.value))}
        className={`${inputCls} pl-9`}
      />
    </div>
  );
}

const toDraft = (goal, pools) =>
  goal
    ? { name: goal.name, saved: String(goal.saved), target: String(goal.target), deadline: goal.deadline || "", poolId: goal.poolId ?? "" }
    : { name: "", saved: "", target: "", deadline: "", poolId: pools[0]?.id ?? "" };

/**
 * Create (goal = null, open = true) or edit (goal set) a savings goal.
 * Shows a live progress preview so changes are visible before saving.
 */
export default function GoalSheet({ open, goal, pools, canDelete, onClose, onSave, onDelete }) {
  const isNew = !goal;
  const [draft, setDraft] = useState(() => toDraft(goal, pools));
  const [lastKey, setLastKey] = useState(null);
  const key = open ? goal?.id ?? "new" : null;
  if (key !== lastKey) {
    setLastKey(key);
    if (open) setDraft(toDraft(goal, pools));
  }
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }));

  const target = parseFloat(draft.target);
  const saved = draft.saved === "" ? 0 : parseFloat(draft.saved);
  const valid = draft.name.trim() && Number.isFinite(target) && target > 0 && Number.isFinite(saved) && saved >= 0;
  const pct = valid ? Math.min(100, Math.round((saved / target) * 100)) : null;

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    const r = (n) => Math.round(n * 100) / 100;
    onSave({
      ...(goal ?? { id: uid() }),
      name: draft.name.trim(),
      saved: r(saved),
      target: r(target),
      deadline: draft.deadline || null,
      poolId: draft.poolId || null,
    });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={isNew ? "New goal" : `Edit ${goal.name}`}
      subtitle={isNew ? "Adds a target to your savings hub" : "Name, amounts and linked pool"}
    >
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <Field label={isNew ? "Goal title" : "Goal / target name"}>
          <input
            value={draft.name}
            maxLength={24}
            autoFocus={isNew}
            onChange={(e) => set("name")(e.target.value)}
            placeholder="e.g. New Car"
            className={inputCls}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target amount">
            <MoneyInput value={draft.target} onChange={set("target")} label="Target amount" />
          </Field>
          <Field label={isNew ? "Starting balance" : "Saved so far"}>
            <MoneyInput value={draft.saved} onChange={set("saved")} label={isNew ? "Starting balance" : "Current saved amount"} placeholder="0" />
          </Field>
        </div>

        <span aria-live="polite" className="inline-flex rounded-full bg-sky px-2.5 py-1 text-xs font-semibold text-royal-ink">
          {pct == null
            ? "Enter a name and a target above 0"
            : `${pct}% saved · ${100 - pct}% left · ${money(Math.max(0, target - saved))} to go`}
        </span>

        <Field label="Target deadline" hint="Optional">
          <input type="date" value={draft.deadline} onChange={(e) => set("deadline")(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Linked budget pool">
          <Select value={draft.poolId} onChange={set("poolId")} label="Linked budget pool">
            {pools.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
            <option value="">Not linked</option>
          </Select>
        </Field>

        <button type="submit" disabled={!valid} className={primaryBtn}>
          {isNew ? "Add goal" : "Save changes"}
        </button>
        {!isNew && (
          <button
            type="button"
            disabled={!canDelete}
            onClick={() => onDelete(goal)}
            className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-rose-500 transition active:scale-[0.98] disabled:text-muted"
          >
            <Trash2 className="size-4" strokeWidth={2} />
            {canDelete ? "Remove goal" : "You need at least one goal"}
          </button>
        )}
      </form>
    </Sheet>
  );
}

/** Edit the monthly savings progress metric. */
export function MonthlySheet({ open, monthly, onClose, onSave }) {
  const [draft, setDraft] = useState({ saved: "", goal: "" });
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setDraft({ saved: String(monthly.saved), goal: String(monthly.goal) });
  }
  const saved = parseFloat(draft.saved);
  const goal = parseFloat(draft.goal);
  const valid = Number.isFinite(saved) && saved >= 0 && Number.isFinite(goal) && goal > 0;

  return (
    <Sheet open={open} onClose={onClose} title="Monthly savings" subtitle="Progress for this month">
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSave({ saved: Math.round(saved * 100) / 100, goal: Math.round(goal * 100) / 100 });
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Saved this month">
            <MoneyInput value={draft.saved} onChange={(v) => setDraft((d) => ({ ...d, saved: v }))} label="Saved this month" />
          </Field>
          <Field label="Monthly goal">
            <MoneyInput value={draft.goal} onChange={(v) => setDraft((d) => ({ ...d, goal: v }))} label="Monthly goal" />
          </Field>
        </div>
        {valid && (
          <span className="inline-flex rounded-full bg-sky px-2.5 py-1 text-xs font-semibold text-royal-ink">
            {Math.min(100, Math.round((saved / goal) * 100))}% of goal · {saved >= goal ? "Streak secured this month" : `${money(goal - saved)} left to keep your streak`}
          </span>
        )}
        <button type="submit" disabled={!valid} className={primaryBtn}>Save</button>
      </form>
    </Sheet>
  );
}
