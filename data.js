import { addDays, defaultCycle, todayISO } from "./cycle.js";


export const POOLS = [
  { id: "main", label: "Main Account", balance: 3200.0, note: "Everyday spending", dot: "bg-ink" },
  { id: "bills", label: "Bills Pool", balance: 1284.5, note: "Rent, utilities & phone", dot: "bg-royal" },
  { id: "fun", label: "Fun Money Pool", balance: 412.75, note: "Guilt-free spending", dot: "bg-amber-400" },
  { id: "investing", label: "Investing Pool", balance: 8940.2, note: "Waiting to be invested", dot: "bg-emerald-500" },
];

export const FILTERS = [
  { id: "all", label: "All" },
  { id: "flow", label: "Income & Expense" },
  { id: "subs", label: "Subscriptions" },
  { id: "targets", label: "Savings Targets" },
  { id: "investing", label: "Investing" },
];


// Daily spend for the current and previous week
export const TREND = {
  labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  thisWeek: [92, 148, 76, 210, 134, 186, 91.86],
  lastWeek: [120, 96, 140, 118, 172, 104, 150],
};

// Colour swatches for pools and categories (full class names so Tailwind picks them up)
export const PALETTE = [
  "bg-ink",
  "bg-royal",
  "bg-[#7C8CFF]",
  "bg-sky",
  "bg-emerald-500",
  "bg-amber-400",
  "bg-rose-400",
  "bg-violet-500",
];

// Budget categories. Income & Expense totals and the spending breakdown are derived from these.
export const CATEGORIES = [
  { id: "housing", name: "Housing", type: "expense", amount: 420, color: "bg-ink" },
  { id: "food", name: "Food", type: "expense", amount: 238.4, color: "bg-royal" },
  { id: "transport", name: "Transport", type: "expense", amount: 146.2, color: "bg-[#7C8CFF]" },
  { id: "other", name: "Other", type: "expense", amount: 133.26, color: "bg-sky" },
  { id: "salary", name: "Salary", type: "income", amount: 1320, color: "bg-emerald-500" },
  { id: "freelance", name: "Freelance", type: "income", amount: 180, color: "bg-amber-400" },
  { id: "dividends", name: "Dividends", type: "income", amount: 37.86, color: "bg-violet-500" },
];

export const SUBSCRIPTIONS = [
  { id: "netflix", brand: "Netflix", plan: "Monthly Plan", price: 14.95, pending: 3.0, digits: "2341", due: "Due Nov 12" },
  { id: "spotify", brand: "Spotify", plan: "Subscription", price: 11.99, pending: 0, digits: "2341", due: "Due Nov 18" },
  { id: "adobe", brand: "Adobe", plan: "Monthly Bill", price: 22.99, pending: 1.5, digits: "8810", due: "Due Nov 21" },
  { id: "icloud", brand: "iCloud+", plan: "Storage 200GB", price: 2.99, pending: 0, digits: "8810", due: "Due Nov 27" },
];

// Deadlines are stored as YYYY-MM-DD; defaults are relative to first launch.
const inDays = (n) => addDays(todayISO(), n);
export const GOALS = [
  { id: "vietnam", name: "Vietnam Trip", target: 4560, saved: 365, deadline: inDays(5), poolId: "fun" },
  { id: "emergency", name: "Emergency Fund", target: 6000, saved: 3870, deadline: inDays(48), poolId: "main" },
  { id: "laptop", name: "New Laptop", target: 1800, saved: 1260, deadline: inDays(21), poolId: "bills" },
];

export const MONTHLY_SAVINGS = { saved: 178, goal: 746, savedTotal: 1200, streak: 3 };

export const PORTFOLIO = {
  value: 12480.64,
  change: 3.42,
  history: [11200, 11420, 11310, 11780, 11690, 12040, 11920, 12260, 12180, 12480.64],
  allocation: [
    { label: "Index funds", pct: 62, color: "bg-ink" },
    { label: "Bonds", pct: 23, color: "bg-royal" },
    { label: "Cash", pct: 15, color: "bg-sky" },
  ],
};

// Investment types; colours are tuned for the dark portfolio card.
export const ASSET_TYPES = [
  { id: "stock", label: "Stock", plural: "Stocks", color: "bg-white" },
  { id: "crypto", label: "Crypto", plural: "Crypto", color: "bg-[#7C8CFF]" },
  { id: "fund", label: "Fund", plural: "Funds", color: "bg-sky" },
  { id: "realestate", label: "Real Estate", plural: "Real Estate", color: "bg-amber-400" },
  { id: "cash", label: "Cash", plural: "Cash", color: "bg-emerald-400" },
];

// Holdings drive the whole Investing view (value = current total value, change = daily %).
export const HOLDINGS = [
  { id: "vti", ticker: "VTI", name: "Vanguard Total Market", type: "fund", qty: 22, buyPrice: 230, value: 6152.4, change: 0.84 },
  { id: "aapl", ticker: "AAPL", name: "Apple", type: "stock", qty: 8, buyPrice: 172, value: 1856.32, change: -0.62 },
  { id: "btc", ticker: "BTC", name: "Bitcoin", type: "crypto", qty: 0.025, buyPrice: 52000, value: 1702.5, change: 2.31 },
  { id: "bnd", ticker: "BND", name: "Total Bond Market", type: "fund", qty: 25, buyPrice: 74, value: 1823.75, change: 0.12 },
  { id: "cash", ticker: "CASH", name: "Brokerage cash", type: "cash", qty: 1, buyPrice: 945.67, value: 945.67, change: 0 },
];

// Logged expenses. Seed entries are treated as already deducted from the Main Account balance above.
// Each expense: { id, amount, categoryId, poolId, note, date: YYYY-MM-DD, createdAt }
const SEED_EXPENSES = [
  [0, 18.4, "food", "Lunch"],
  [-1, 42.1, "transport", "Fuel"],
  [-2, 64.3, "food", "Groceries"],
  [-3, 12.5, "other", "Pharmacy"],
  [-4, 26.0, "food", "Dinner out"],
  [-6, 9.75, "transport", "Parking"],
  [-8, 48.2, "food", "Groceries"],
  [-9, 30.0, "other", "Gift"],
  [-11, 22.6, "transport", "Rideshare"],
  [-12, 15.9, "food", "Coffee & snacks"],
];
export const EXPENSES = SEED_EXPENSES.map(([d, amount, categoryId, note], i) => ({
  id: `seed${i}`,
  amount,
  categoryId,
  poolId: "main",
  note,
  date: inDays(d),
  createdAt: `seed${String(i).padStart(2, "0")}`,
}));

export const DEFAULTS = {
  theme: "light",
  currency: "USD",
  hidden: false,
  profile: { name: "Kevin", email: "kevin@example.com", initials: "", color: "bg-royal", photo: null, plan: "Pro Member" },
  pools: POOLS,
  categories: CATEGORIES,
  subscriptions: SUBSCRIPTIONS,
  goals: GOALS,
  holdings: HOLDINGS,
  monthly: MONTHLY_SAVINGS,
  expenses: EXPENSES,
  paychecks: [],
  cycle: defaultCycle(),
  security: { faceId: false, hideOnLaunch: false },
};
