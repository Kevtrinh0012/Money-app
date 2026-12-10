import { useState } from "react";
import { Trash2 } from "lucide-react";
import Sheet, { Field, cleanAmount, inputCls, primaryBtn } from "./Sheet.jsx";
import { money, sym } from "../format.js";
import { fmtPct, pctOf } from "../budget.js";
import { uid } from "../store.js";
import { ASSET_TYPES } from "../data.js";

function NumInput({ value, onChange, label, prefix, suffix, placeholder = "0", allowNegative }) {
  const clean = (v) => {
    const neg = allowNegative && v.trim().startsWith("-");
    return (neg ? "-" : "") + cleanAmount(v);
  };
  return (
    <div className="relative">
      {prefix && <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">{prefix}</span>}
      <input
        inputMode="decimal"
        aria-label={label}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(clean(e.target.value))}
        className={`${inputCls} ${prefix ? "pl-9" : ""} ${suffix ? "pr-10" : ""}`}
      />
      {suffix && <span className="absolute right-4 top-1/2 -translate-y-1/2 font-semibold text-muted">{suffix}</span>}
    </div>
  );
}

const Badge = ({ children }) => (
  <span aria-live="polite" className="inline-flex rounded-full bg-sky px-2.5 py-1 text-xs font-semibold text-royal-ink">
    {children}
  </span>
);

const toDraft = (h) =>
  h
    ? { ticker: h.ticker, name: h.name || "", type: h.type, qty: String(h.qty), buyPrice: String(h.buyPrice), value: String(h.value), change: String(h.change ?? 0) }
    : { ticker: "", name: "", type: "stock", qty: "", buyPrice: "", value: "", change: "" };

const num = (s) => (s === "" || s === "-" ? NaN : parseFloat(s));

/** Add (holding = null) or edit a single investment. */
export default function InvestmentSheet({ open, holding, base, onClose, onSave, onDelete }) {
  const isNew = !holding;
  const [draft, setDraft] = useState(() => toDraft(holding));
  const [lastKey, setLastKey] = useState(null);
  const key = open ? holding?.id ?? "new" : null;
  if (key !== lastKey) {
    setLastKey(key);
    if (open) setDraft(toDraft(holding));
  }
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }));

  const qty = num(draft.qty);
  const price = num(draft.buyPrice);
  const cost = Number.isFinite(qty) && Number.isFinite(price) ? qty * price : NaN;
  // Current value falls back to the purchase cost when left blank.
  const value = draft.value === "" ? cost : num(draft.value);
  const change = draft.change === "" ? 0 : num(draft.change);
  const valid =
    draft.ticker.trim() && qty > 0 && price >= 0 && Number.isFinite(value) && value >= 0 && Number.isFinite(change) && Math.abs(change) < 1000;
  const pl = value - cost;

  const submit = (e) => {
    e.preventDefault();
    if (!valid) return;
    onSave({
      ...(holding ?? { id: uid() }),
      ticker: draft.ticker.trim().toUpperCase(),
      name: draft.name.trim(),
      type: draft.type,
      qty: Math.round(qty * 1e8) / 1e8,
      buyPrice: Math.round(price * 1e4) / 1e4,
      value: Math.round(value * 100) / 100,
      change: Math.round(change * 100) / 100,
    });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={isNew ? "Add investment" : `Edit ${holding.ticker}`}
      subtitle={isNew ? "Adds a holding to your portfolio" : "Update the values directly"}
    >
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <div className="grid grid-cols-[2fr_3fr] gap-3">
          <Field label="Ticker / symbol">
            <input
              value={draft.ticker}
              maxLength={10}
              autoFocus={isNew}
              onChange={(e) => set("ticker")(e.target.value.toUpperCase())}
              placeholder="e.g. TSLA"
              className={`${inputCls} uppercase`}
            />
          </Field>
          <Field label="Asset name" hint="Optional">
            <input value={draft.name} maxLength={28} onChange={(e) => set("name")(e.target.value)} placeholder="e.g. Tesla" className={inputCls} />
          </Field>
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-muted">Type</span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Asset type">
            {ASSET_TYPES.map((t) => {
              const on = draft.type === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set("type")(t.id)}
                  className={`h-10 rounded-full border px-4 text-sm font-semibold transition active:scale-95 ${on ? "glow border-solid bg-solid text-on-solid" : "border-line text-muted"}`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantity">
            <NumInput value={draft.qty} onChange={set("qty")} label="Quantity" />
          </Field>
          <Field label="Purchase price">
            <NumInput value={draft.buyPrice} onChange={set("buyPrice")} label="Purchase price per unit" prefix={sym()} placeholder="0.00" />
          </Field>
        </div>

        <Field label="Current total value" hint={Number.isFinite(cost) ? `Leave blank to use the cost (${money(cost)})` : undefined}>
          <NumInput value={draft.value} onChange={set("value")} label="Current total value" prefix={sym()} placeholder="0.00" />
        </Field>

        {!isNew && (
          <Field label="Daily change">
            <NumInput value={draft.change} onChange={set("change")} label="Daily change percent" suffix="%" placeholder="0.00" allowNegative />
          </Field>
        )}

        <Badge>
          {valid
            ? `${pl >= 0 ? "+" : "−"}${money(Math.abs(pl))} (${cost > 0 ? `${pl >= 0 ? "+" : "−"}${Math.abs((pl / cost) * 100).toFixed(1)}%` : "—"}) · ${base > 0 ? `${fmtPct(pctOf(value, base))} of Main Account` : "Main Account is empty"}`
            : "Enter a ticker, a quantity above 0 and a purchase price"}
        </Badge>

        <button type="submit" disabled={!valid} className={primaryBtn}>
          {isNew ? "Add investment" : "Save changes"}
        </button>
        {!isNew && (
          <button
            type="button"
            onClick={() => onDelete(holding)}
            className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-rose-500 transition active:scale-[0.98]"
          >
            <Trash2 className="size-4" strokeWidth={2} /> Remove holding
          </button>
        )}
      </form>
    </Sheet>
  );
}

/** Edit portfolio-level metrics; holdings are scaled proportionally to match. */
export function PortfolioSheet({ open, summary, base, empty, onClose, onSave }) {
  const [draft, setDraft] = useState({ value: "", cost: "" });
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setDraft({ value: String(summary.value), cost: String(summary.cost) });
  }
  const value = num(draft.value);
  const cost = num(draft.cost);
  const valid = !empty && Number.isFinite(value) && value >= 0 && Number.isFinite(cost) && cost >= 0;
  const pl = value - cost;

  return (
    <Sheet open={open} onClose={onClose} title="Portfolio metrics" subtitle="Holdings scale proportionally to match">
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSave({ value: Math.round(value * 100) / 100, cost: Math.round(cost * 100) / 100 });
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Total value">
            <NumInput value={draft.value} onChange={(v) => setDraft((d) => ({ ...d, value: v }))} label="Total portfolio value" prefix={sym()} placeholder="0.00" />
          </Field>
          <Field label="Total invested">
            <NumInput value={draft.cost} onChange={(v) => setDraft((d) => ({ ...d, cost: v }))} label="Total invested (cost basis)" prefix={sym()} placeholder="0.00" />
          </Field>
        </div>
        <Badge>
          {empty
            ? "Add an investment first"
            : valid
              ? `Profit/Loss ${pl >= 0 ? "+" : "−"}${money(Math.abs(pl))}${cost > 0 ? ` (${pl >= 0 ? "+" : "−"}${Math.abs((pl / cost) * 100).toFixed(1)}%)` : ""} · ${base > 0 ? `${fmtPct(pctOf(value, base))} of Main Account` : "Main Account is empty"}`
              : "Enter both amounts"}
        </Badge>
        <button type="submit" disabled={!valid} className={primaryBtn}>Save</button>
      </form>
    </Sheet>
  );
}
