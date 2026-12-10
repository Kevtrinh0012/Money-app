// Budget cycles: "monthly" (1st → end of month) or "biweekly" (repeating custom pay periods).
// Dates are stored as local YYYY-MM-DD strings; maths is done on whole days to dodge DST/timezone drift.

const DAY = 86_400_000;
const pad = (n) => String(n).padStart(2, "0");

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s) => {
  const [y, m, d] = String(s).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const todayISO = () => toISO(new Date());

/** Whole-day index of a local date, so differences are exact day counts. */
const dayNum = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
const fromDayNum = (n) => {
  const u = new Date(n * DAY);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
};
export const daysBetween = (a, b) => dayNum(fromISO(b)) - dayNum(fromISO(a));
export const addDays = (iso, n) => toISO(fromDayNum(dayNum(fromISO(iso)) + n));

export const MIN_PERIOD = 7;
export const MAX_PERIOD = 31;
export const clampLength = (n) => Math.min(MAX_PERIOD, Math.max(MIN_PERIOD, Math.round(n) || 14));

// ---- Paycheck cycles: a window runs from one paycheck date up to the day before the next one. ----
export const DEFAULT_PAYDAYS = [5, 15];
const lastDom = (y, m) => new Date(y, m + 1, 0).getDate();
const normDays = (paydays) => {
  const ds = [...new Set((paydays ?? []).map((n) => Math.round(Number(n))).filter((n) => n >= 1 && n <= 31))].sort((a, b) => a - b);
  return ds.length ? ds : DEFAULT_PAYDAYS;
};
const paydaysInMonth = (y, m, paydays) => normDays(paydays).map((d) => toISO(new Date(y, m, Math.min(d, lastDom(y, m)))));

/** First scheduled payday strictly after `iso`. */
export function nextPayday(iso, paydays) {
  const d = fromISO(iso);
  for (let k = 0; k < 3; k++) {
    const first = new Date(d.getFullYear(), d.getMonth() + k, 1);
    for (const s of paydaysInMonth(first.getFullYear(), first.getMonth(), paydays)) if (s > iso) return s;
  }
  return addDays(iso, 14);
}

/** Latest scheduled payday on or before `iso`. */
export function prevPayday(iso, paydays) {
  const d = fromISO(iso);
  for (let k = 0; k < 3; k++) {
    const first = new Date(d.getFullYear(), d.getMonth() - k, 1);
    const list = paydaysInMonth(first.getFullYear(), first.getMonth(), paydays).filter((s) => s <= iso);
    if (list.length) return list[list.length - 1];
  }
  return addDays(iso, -14);
}

/**
 * Window for the paycheck dated `date`. `dates` are all logged paycheck dates (any order).
 * With a later paycheck logged it ends the day before; otherwise it runs to the day before the next
 * scheduled payday and keeps stretching if that payday has passed without being logged (a late paycheck).
 */
export function paycheckWindowFor(date, dates, paydays, today = todayISO()) {
  const later = [...dates].filter((x) => x > date).sort()[0];
  let next = later;
  if (!next) {
    next = nextPayday(date, paydays);
    while (next <= today) next = nextPayday(next, paydays);
  }
  return { start: date, end: addDays(next, -1), open: !later };
}

/** Default cycle settings: monthly, with a bi-weekly pay period anchored on the 1st of this month. */
export function defaultCycle() {
  const now = new Date();
  return { mode: "monthly", anchor: toISO(new Date(now.getFullYear(), now.getMonth(), 1)), length: 14 };
}

/** Resolves the active window for a cycle config on a given day. */
export function activeCycle(cycle, today = todayISO(), paycheckDates = []) {
  const t = fromISO(today);
  let start, end;
  if (cycle?.mode === "paycheck") {
    const cur = [...paycheckDates].filter((d) => d <= today).sort().pop();
    if (cur) {
      ({ start, end } = paycheckWindowFor(cur, paycheckDates, cycle.paydays, today));
    } else {
      start = prevPayday(today, cycle.paydays);
      end = addDays(nextPayday(today, cycle.paydays), -1);
    }
  } else if (cycle?.mode === "biweekly") {
    const len = clampLength(cycle.length);
    const anchor = cycle.anchor || today;
    const n = Math.floor(daysBetween(anchor, today) / len);
    start = addDays(anchor, n * len);
    end = addDays(start, len - 1);
  } else {
    start = toISO(new Date(t.getFullYear(), t.getMonth(), 1));
    end = toISO(new Date(t.getFullYear(), t.getMonth() + 1, 0));
  }
  const total = daysBetween(start, end) + 1;
  const elapsed = daysBetween(start, today) + 1; // today counts as a day used
  return {
    mode: cycle?.mode === "biweekly" || cycle?.mode === "paycheck" ? cycle.mode : "monthly",
    start,
    end,
    total,
    elapsed,
    daysLeft: Math.max(0, total - elapsed + 1), // includes today
    progress: Math.min(1, Math.max(0, elapsed / total)),
  };
}

export const inWindow = (iso, win) => iso >= win.start && iso <= win.end;

const md = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
export const fmtDay = (iso) => md.format(fromISO(iso));
export const fmtRange = (win) => `${fmtDay(win.start)} – ${fmtDay(win.end)}`;
export const fmtLeft = (win) => (win.daysLeft <= 1 ? "Last day" : `${win.daysLeft} days left`);

/** Expenses logged inside the window, newest first. */
export const expensesIn = (expenses, win) =>
  expenses.filter((e) => inWindow(e.date, win)).sort((a, b) => (b.date + (b.createdAt ?? "")).localeCompare(a.date + (a.createdAt ?? "")));

/** Total spent per category id within the window. */
export function spentByCategory(expenses, win) {
  const out = {};
  for (const e of expenses) if (inWindow(e.date, win)) out[e.categoryId] = (out[e.categoryId] ?? 0) + e.amount;
  return out;
}

/** Daily spend for the last 7 days and the 7 before that, ending today. */
export function weeklyTrend(expenses, today = todayISO()) {
  const wk = new Intl.DateTimeFormat("en-US", { weekday: "short" });
  const byDay = {};
  for (const e of expenses) byDay[e.date] = (byDay[e.date] ?? 0) + e.amount;
  const labels = [], thisWeek = [], lastWeek = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i);
    labels.push(wk.format(fromISO(d)));
    thisWeek.push(Math.round((byDay[d] ?? 0) * 100) / 100);
    lastWeek.push(Math.round((byDay[addDays(d, -7)] ?? 0) * 100) / 100);
  }
  return { labels, thisWeek, lastWeek };
}
