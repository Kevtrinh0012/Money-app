// Paycheck budgets: every paycheck snapshots its own plan (dollars per expense category).
// Unspent plan money ("leftovers") is what remains once the paycheck's window has closed.
// Dates are local YYYY-MM-DD strings, same as cycle.js.

import { addDays, fromISO, inWindow, paycheckWindowFor, toISO, todayISO } from "./cycle.js";

const r2 = (n) => Math.round(n * 100) / 100;

export const sortPaychecks = (list) =>
  [...(list ?? [])].sort((a, b) => a.date.localeCompare(b.date) || String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? "")));

/** A category counts as saving when flagged, else by name (trip / emergency / invest / saving). */
export const isSaving = (c) => (typeof c.saving === "boolean" ? c.saving : /vietnam|trip|emergency|invest|saving/i.test(c.name ?? ""));

/**
 * Suggested plan for a paycheck. Dollar-mode expense categories keep their dollar amount (fixed costs);
 * percent-mode ones share what's left in proportion to their percentages, with any rounding
 * remainder going to the Fun category (or the biggest share).
 */
export function suggestPlan(rawCategories, amount) {
  const cats = rawCategories.filter((c) => c.type === "expense");
  const plan = {};
  let fixedTotal = 0;
  for (const c of cats) {
    if (c.mode === "percent") plan[c.id] = 0;
    else {
      plan[c.id] = r2(c.amount ?? 0);
      fixedTotal += plan[c.id];
    }
  }
  const remainder = Math.max(0, r2(amount - fixedTotal));
  const pct = cats.filter((c) => c.mode === "percent" && (c.pct ?? 0) > 0);
  const sum = pct.reduce((s, c) => s + c.pct, 0);
  if (sum > 0 && remainder > 0) {
    let given = 0;
    for (const c of pct) {
      plan[c.id] = r2((remainder * c.pct) / sum);
      given += plan[c.id];
    }
    const drift = r2(remainder - given);
    if (drift !== 0) {
      const target = pct.find((c) => /fun/i.test(c.name)) ?? pct.reduce((a, b) => (b.pct > a.pct ? b : a));
      plan[target.id] = r2(plan[target.id] + drift);
    }
  }
  return plan;
}

export const planTotal = (plan) => r2(Object.values(plan ?? {}).reduce((s, v) => s + (Number(v) || 0), 0));

/** Everything about one paycheck: its window, plan vs spending per category, and the purchases in it. */
export function summarize(pc, ctx) {
  const { paychecks, expenses, categories, paydays, today = todayISO() } = ctx;
  const win = paycheckWindowFor(pc.date, paychecks.map((p) => p.date), paydays, today);
  const inside = expenses.filter((e) => inWindow(e.date, win)).sort((a, b) => (b.date + (b.createdAt ?? "")).localeCompare(a.date + (a.createdAt ?? "")));
  const spentBy = {};
  for (const e of inside) spentBy[e.categoryId] = r2((spentBy[e.categoryId] ?? 0) + e.amount);
  const cats = categories.filter((c) => c.type === "expense");
  const rows = cats
    .map((c) => {
      const budget = r2(pc.plan?.[c.id] ?? 0);
      const spent = spentBy[c.id] ?? 0;
      return { cat: c, budget, spent, left: r2(budget - spent) };
    })
    .filter((r) => r.budget > 0 || r.spent > 0);
  const known = new Set(cats.map((c) => c.id));
  const stray = r2(Object.entries(spentBy).filter(([id]) => !known.has(id)).reduce((s, [, v]) => s + v, 0));
  const budgetTotal = r2(rows.reduce((s, r) => s + r.budget, 0));
  const spentTotal = r2(rows.reduce((s, r) => s + r.spent, 0) + stray);
  return {
    pc,
    win,
    open: win.open,
    rows,
    stray,
    expenses: inside,
    budgetTotal,
    spentTotal,
    leftTotal: r2(budgetTotal - spentTotal),
    leftSpending: r2(rows.filter((r) => !isSaving(r.cat)).reduce((s, r) => s + r.left, 0)),
    unassigned: r2(pc.amount - budgetTotal),
  };
}

/**
 * Leftovers: unspent plan money from every finished paycheck, per category. The paycheck still
 * running is reported separately (`openLeft`) because it may still be spent.
 */
export function leftovers(ctx) {
  const list = sortPaychecks(ctx.paychecks);
  const full = { ...ctx, paychecks: list };
  const items = list.map((pc) => summarize(pc, full));
  const totals = {};
  let openLeft = 0;
  for (const it of items) {
    if (it.open) {
      openLeft = r2(openLeft + it.leftSpending);
      continue;
    }
    for (const r of it.rows) totals[r.cat.id] = r2((totals[r.cat.id] ?? 0) + r.left);
  }
  const all = ctx.categories
    .filter((c) => c.type === "expense" && Math.abs(totals[c.id] ?? 0) > 0.004)
    .map((c) => ({ cat: c, left: totals[c.id] }))
    .sort((a, b) => b.left - a.left);
  // Spending categories are real leftovers; saving ones are plan money that was never logged as moved.
  const rows = all.filter((r) => !isSaving(r.cat));
  const saveRows = all.filter((r) => isSaving(r.cat));
  return { items: items.slice().reverse(), rows, saveRows, totalLeft: r2(rows.reduce((s, r) => s + r.left, 0)), openLeft };
}

export const monthStart = (iso) => iso.slice(0, 7) + "-01";
export const monthEnd = (iso) => {
  const d = fromISO(monthStart(iso));
  return toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
};
export const shiftMonth = (iso, n) => {
  const d = fromISO(monthStart(iso));
  return toISO(new Date(d.getFullYear(), d.getMonth() + n, 1));
};
const monthFmt = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
export const fmtMonth = (iso) => monthFmt.format(fromISO(iso));

/** End-of-month overview: take-home, plan vs spending by category, paychecks in the month, saving rate. */
export function monthReview(month, ctx) {
  const list = sortPaychecks(ctx.paychecks);
  const full = { ...ctx, paychecks: list };
  const from = monthStart(month);
  const to = monthEnd(month);
  const win = { start: from, end: to };
  const inMonth = list.filter((p) => inWindow(p.date, win));
  const income = r2(inMonth.reduce((s, p) => s + p.amount, 0));
  const cats = ctx.categories.filter((c) => c.type === "expense");
  const spentBy = {};
  for (const e of ctx.expenses) if (inWindow(e.date, win)) spentBy[e.categoryId] = r2((spentBy[e.categoryId] ?? 0) + e.amount);
  const rows = cats
    .map((c) => {
      const budget = r2(inMonth.reduce((s, p) => s + (p.plan?.[c.id] ?? 0), 0));
      const spent = spentBy[c.id] ?? 0;
      return { cat: c, budget, spent, left: r2(budget - spent), saving: isSaving(c) };
    })
    .filter((r) => r.budget > 0 || r.spent > 0);
  const known = new Set(cats.map((c) => c.id));
  const stray = r2(Object.entries(spentBy).filter(([id]) => !known.has(id)).reduce((s, [, v]) => s + v, 0));
  const budgetTotal = r2(rows.reduce((s, r) => s + r.budget, 0));
  const spentTotal = r2(rows.reduce((s, r) => s + r.spent, 0) + stray);
  const spendRows = rows.filter((r) => !r.saving);
  const saveRows = rows.filter((r) => r.saving);
  const savedPlan = r2(saveRows.reduce((s, r) => s + r.budget, 0));
  const kept = r2(spendRows.reduce((s, r) => s + r.left, 0));
  return {
    month: from,
    paychecks: inMonth.map((p) => summarize(p, full)),
    income,
    rows,
    spendRows,
    saveRows,
    stray,
    budgetTotal,
    spentTotal,
    savedPlan,
    savingRate: income > 0 ? savedPlan / income : 0,
    kept,
    spentOnSpending: r2(spendRows.reduce((s, r) => s + r.spent, 0) + stray),
  };
}

/** Months worth offering in the picker: from the first paycheck/expense up to the current month. */
export function monthOptions(paychecks, expenses, today = todayISO()) {
  const first = [...paychecks.map((p) => p.date), ...expenses.map((e) => e.date)].sort()[0] ?? today;
  const out = [];
  let m = monthStart(first);
  const last = monthStart(today);
  while (m <= last && out.length < 120) {
    out.push(m);
    m = shiftMonth(m, 1);
  }
  return out.length ? out : [last];
}

export { addDays };
