// Main Account Balance is the master baseline (100%) for every percent-based pool and category.
export const MAIN_ID = "main";

export const mainPool = (pools) => pools.find((p) => p.id === MAIN_ID) ?? pools[0];
export const isMain = (pool, pools) => mainPool(pools)?.id === pool?.id;
export const baselineOf = (pools) => Math.max(0, mainPool(pools)?.balance ?? 0);

const round2 = (n) => Math.round(n * 100) / 100;

/** Dollar value of a pool/category. Percent-mode items are derived from the baseline. */
export function valueOf(item, base, field) {
  if (item.mode === "percent") return round2(((item.pct ?? 0) / 100) * base);
  return item[field] ?? 0;
}

/** Share of the Main Account a dollar amount represents (null when there's no baseline). */
export const pctOf = (amount, base) => (base > 0 ? (amount / base) * 100 : null);
export const fmtPct = (p) => (p == null || !Number.isFinite(p) ? "—" : `${p.toFixed(1)}%`);

/** Returns pools with `balance` resolved to dollars (main stays fixed). */
export function resolvePools(pools) {
  const base = baselineOf(pools);
  const mainId = mainPool(pools)?.id;
  return pools.map((p) => {
    if (p.id === mainId) return p;
    // Percent pools: their share of the baseline, minus whatever expenses have drawn from them.
    const drawn = p.mode === "percent" ? p.drawn ?? 0 : 0;
    return { ...p, balance: round2(valueOf(p, base, "balance") - drawn) };
  });
}

export function resolveCategories(categories, pools) {
  const base = baselineOf(pools);
  return categories.map((c) => ({ ...c, amount: valueOf(c, base, "amount") }));
}

/**
 * Applies (sign = -1) or refunds (sign = +1) an expense against the pools.
 * Every expense comes out of the Main Account baseline. If it was drawn from another pool,
 * that pool's available balance drops too: dollar pools lose it from their balance, percent
 * pools track it as `drawn` so their share keeps following the (now smaller) baseline and a
 * refund restores exactly what was taken.
 */
export function applyExpense(pools, exp, sign) {
  const mainId = mainPool(pools)?.id;
  const delta = sign * (exp?.amount ?? 0);
  return pools.map((p) => {
    if (p.id === mainId) return { ...p, balance: round2((p.balance ?? 0) + delta) };
    if (p.id !== exp.poolId) return p;
    if (p.mode === "percent") return { ...p, drawn: Math.max(0, round2((p.drawn ?? 0) - delta)) };
    return { ...p, balance: round2((p.balance ?? 0) + delta) };
  });
}

/** Pool an expense was drawn from, falling back to the Main Account for legacy/removed pools. */
export const expensePoolId = (exp, pools) => (pools.some((p) => p.id === exp.poolId) ? exp.poolId : mainPool(pools)?.id);
