import { useEffect, useState } from "react";
import Sheet, { Field, cleanAmount, inputCls, primaryBtn } from "./Sheet.jsx";
import { sym } from "../format.js";

export default function EditPriceSheet({ sub, onClose, onSave, onRemove }) {
  const [price, setPrice] = useState("");
  const [plan, setPlan] = useState("");
  useEffect(() => {
    if (sub) {
      setPrice(String(sub.price));
      setPlan(sub.plan);
    }
  }, [sub]);
  const value = parseFloat(price);
  const valid = Number.isFinite(value) && value >= 0 && value < 100000;

  return (
    <Sheet open={!!sub} onClose={onClose} title={`Edit ${sub?.brand ?? ""}`} subtitle="Update the monthly price">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSave({ ...sub, price: Math.round(value * 100) / 100, plan: plan.trim() || sub.plan });
        }}
      >
        <label className="mt-6 flex items-baseline justify-center gap-1 text-ink">
          <span className="text-3xl font-bold text-ink/30">{sym()}</span>
          <input
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(cleanAmount(e.target.value))}
            aria-label="Monthly price"
            className="w-48 bg-transparent text-center text-5xl font-extrabold tracking-tight outline-none"
          />
        </label>
        <div className="mt-6">
          <Field label="Plan label">
            <input value={plan} onChange={(e) => setPlan(e.target.value)} className={inputCls} maxLength={28} />
          </Field>
        </div>
        <button type="submit" disabled={!valid} className={`mt-6 ${primaryBtn}`}>
          Save price
        </button>
        <button type="button" onClick={() => onRemove(sub)} className="mt-2 h-12 w-full rounded-full text-sm font-semibold text-rose-500 transition active:scale-[0.98]">
          Cancel subscription
        </button>
      </form>
    </Sheet>
  );
}
