export const CURRENCIES = [
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "JPY", symbol: "¥", label: "Japanese Yen" },
];

const make = (code) => new Intl.NumberFormat("en-US", { style: "currency", currency: code });
let current = "USD";
let fmt = make(current);

// Called by App during render so every formatter below uses the chosen currency.
export function setCurrency(code) {
  if (code === current || !CURRENCIES.some((c) => c.code === code)) return;
  current = code;
  fmt = make(code);
}

export const sym = () => CURRENCIES.find((c) => c.code === current).symbol;
export const money = (n) => fmt.format(n);
export const masked = (dots = 4) => `${sym()}${"•".repeat(dots)}`;
export const splitMoney = (n) => {
  const s = fmt.format(n);
  const i = s.lastIndexOf(".");
  return i < 0 ? { whole: s, cents: null } : { whole: s.slice(0, i), cents: s.slice(i + 1) };
};
