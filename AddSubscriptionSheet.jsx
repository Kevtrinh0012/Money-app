import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import Sheet, { Field, cleanAmount, inputCls, primaryBtn } from "./Sheet.jsx";
import { money, sym } from "../format.js";
import { uid } from "../store.js";

export function AddSubButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glow flex h-10 shrink-0 items-center gap-1 rounded-full bg-solid pl-3 pr-4 text-[13px] font-semibold text-on-solid transition hover:opacity-90 active:scale-95"
    >
      <Plus className="size-4" strokeWidth={2.4} /> Add Subscription
    </button>
  );
}

const CYCLES = [
  { id: "monthly", label: "Monthly" },
  { id: "yearly", label: "Yearly" },
];

export function Select({ value, onChange, children, label }) {
  return (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={`${inputCls} appearance-none pr-10`}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </div>
  );
}

const blank = (pools, categories) => ({
  name: "",
  cycle: "monthly",
  cost: "",
  category: categories.find((c) => c.type === "expense")?.id ?? "",
  poolId: pools[0]?.id ?? "",
});

export default function AddSubscriptionSheet({ open, pools, categories, onClose, onSave }) {
  const expenseCats = categories.filter((c) => c.type === "expense");
  const [draft, setDraft] = useState(() => blank(pools, categories));
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setDraft(blank(pools, categories));
  }
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }));
  const cost = parseFloat(draft.cost);
  const valid = draft.name.trim() && Number.isFinite(cost) && cost >= 0 && cost < 100000;

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    const price = Math.round(cost * 100) / 100;
    const due = new Date();
    due.setMonth(due.getMonth() + (draft.cycle === "yearly" ? 12 : 1));
    const pool = pools.find((p) => p.id === draft.poolId);
    onSave({
      id: uid(),
      brand: draft.name.trim(),
      plan: draft.cycle === "yearly" ? "Yearly Plan" : "Monthly Plan",
      cycle: draft.cycle,
      price,
      pending: 0,
      category: draft.category,
      poolId: pool?.id ?? null,
      digits: String(1000 + Math.floor(Math.random() * 9000)),
      due: `Due ${due.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
    });
  };

  return (
    <Sheet open={open} onClose={onClose} title="Add subscription" subtitle="Adds a new card to your deck">
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <Field label="Service name">
          <input value={draft.name} maxLength={24} onChange={(e) => set("name")(e.target.value)} placeholder="e.g. YouTube Premium" className={inputCls} />
        </Field>

        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-muted">Billing cycle</span>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-canvas p-1" role="radiogroup" aria-label="Billing cycle">
            {CYCLES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={draft.cycle === c.id}
                onClick={() => set("cycle")(c.id)}
                className={`h-10 rounded-full text-sm font-semibold transition ${draft.cycle === c.id ? "glow bg-solid text-on-solid" : "text-muted"}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <Field label={`Monthly cost (${sym()})`}>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">{sym()}</span>
            <input inputMode="decimal" value={draft.cost} onChange={(e) => set("cost")(cleanAmount(e.target.value))} placeholder="0.00" className={`${inputCls} pl-9`} />
          </div>
          {Number.isFinite(cost) && draft.cycle === "yearly" && (
            <span className="mt-2 inline-flex rounded-full bg-sky px-2.5 py-1 text-xs font-semibold text-royal-ink">
              ({money(cost * 12)} billed yearly)
            </span>
          )}
        </Field>

        <Field label="Category">
          <Select value={draft.category} onChange={set("category")} label="Category">
            {expenseCats.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
            <option value="">Uncategorised</option>
          </Select>
        </Field>

        <Field label="Primary card / pool">
          <Select value={draft.poolId} onChange={set("poolId")} label="Primary card or pool">
            {pools.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </Select>
        </Field>

        <button type="submit" disabled={!valid} className={primaryBtn}>
          Add subscription
        </button>
      </form>
    </Sheet>
  );
}
