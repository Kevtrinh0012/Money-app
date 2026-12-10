import { useEffect, useState } from "react";
import Sheet, { cleanAmount, primaryBtn } from "./Sheet.jsx";
import { sym } from "../format.js";

const QUICK = [25, 50, 100, 250];

export default function AddMoneySheet({ open, pool, onClose, onConfirm }) {
  const [amount, setAmount] = useState("");
  useEffect(() => {
    if (open) setAmount("");
  }, [open]);

  const value = parseFloat(amount);
  const valid = Number.isFinite(value) && value > 0 && value < 1_000_000;

  return (
    <Sheet open={open} onClose={onClose} title="Add money" subtitle={`to ${pool?.label ?? ""}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onConfirm(Math.round(value * 100) / 100);
        }}
      >
        <label className="mt-6 flex items-baseline justify-center gap-1 text-ink">
          <span className="text-3xl font-bold text-ink/30">{sym()}</span>
          <input
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(cleanAmount(e.target.value))}
            aria-label="Amount"
            className="w-48 bg-transparent text-center text-5xl font-extrabold tracking-tight outline-none placeholder:text-ink/15"
          />
        </label>
        <div className="mt-6 grid grid-cols-4 gap-2">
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
        <button type="submit" disabled={!valid} className={`mt-6 ${primaryBtn}`}>
          Confirm
        </button>
      </form>
    </Sheet>
  );
}
