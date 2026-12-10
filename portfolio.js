// Pure portfolio maths shared by the Investing hub and its editors.
const r2 = (n) => Math.round(n * 100) / 100;

export const costOf = (h) => (h.qty || 0) * (h.buyPrice || 0);

export function summarize(holdings) {
  const value = holdings.reduce((s, h) => s + (h.value || 0), 0);
  const cost = holdings.reduce((s, h) => s + costOf(h), 0);
  const pl = value - cost;
  const plPct = cost > 0 ? (pl / cost) * 100 : 0;
  const dayPct = value > 0 ? holdings.reduce((s, h) => s + (h.value || 0) * (h.change || 0), 0) / value : 0;
  const dayAbs = value - value / (1 + dayPct / 100);
  return { value: r2(value), cost: r2(cost), pl: r2(pl), plPct, dayPct, dayAbs: r2(dayAbs) };
}

export function allocation(holdings, types) {
  const total = holdings.reduce((s, h) => s + (h.value || 0), 0);
  return types
    .map((t) => {
      const v = holdings.filter((h) => h.type === t.id).reduce((s, h) => s + (h.value || 0), 0);
      return { ...t, value: v, pct: total > 0 ? (v / total) * 100 : 0 };
    })
    .filter((a) => a.value > 0);
}

/** Scales every holding so the portfolio hits new totals (used by the portfolio-metric editor). */
export function rescale(holdings, { value, cost }) {
  const cur = summarize(holdings);
  const vf = cur.value > 0 ? value / cur.value : null;
  const cf = cur.cost > 0 ? cost / cur.cost : null;
  const out = holdings.map((h, i) => ({
    ...h,
    // If the portfolio was empty, put the whole amount on the first holding.
    value: r2(vf == null ? (i === 0 ? value : 0) : h.value * vf),
    buyPrice: cf == null ? (i === 0 && h.qty ? cost / h.qty : h.buyPrice) : Math.round(h.buyPrice * cf * 1e6) / 1e6,
  }));
  // Put any rounding remainder on the largest holding so the total matches exactly.
  if (out.length) {
    const diff = r2(value - out.reduce((s, h) => s + h.value, 0));
    const big = out.reduce((m, h, i) => (h.value > out[m].value ? i : m), 0);
    if (diff) out[big] = { ...out[big], value: r2(out[big].value + diff) };
  }
  return out;
}

export const TIMEFRAMES = [
  { id: "1D", points: 25, hours: 24, vol: 0.004 },
  { id: "1W", points: 29, hours: 24 * 7, vol: 0.012 },
  { id: "1M", points: 31, hours: 24 * 30, vol: 0.022 },
  { id: "1Y", points: 53, hours: 24 * 365, vol: 0.045 },
  { id: "ALL", points: 61, hours: 24 * 365 * 3, vol: 0.06 },
];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic performance series that always ends at today's value.
 * 1D starts from yesterday's close (daily %), ALL starts at cost basis; the rest interpolate.
 */
export function series(tfId, summary) {
  const tf = TIMEFRAMES.find((t) => t.id === tfId) ?? TIMEFRAMES[0];
  const end = summary.value;
  const growth = summary.cost > 0 ? end / summary.cost : 1;
  const share = { "1D": null, "1W": 0.03, "1M": 0.09, "1Y": 0.45, ALL: 1 }[tf.id];
  const start = share == null ? end - summary.dayAbs : end / Math.pow(growth, share);
  const rand = rng(tf.points * 7919 + tf.id.charCodeAt(0));
  const walk = [0];
  for (let i = 1; i < tf.points; i++) walk.push(walk[i - 1] + (rand() - 0.5));
  const last = walk[walk.length - 1];
  const detr = walk.map((w, i) => w - (last * i) / (tf.points - 1));
  const amp = Math.max(...detr.map(Math.abs)) || 1;
  const now = Date.now();
  return detr.map((d, i) => {
    const t = i / (tf.points - 1);
    const v = i === tf.points - 1 ? end : start + (end - start) * t + (d / amp) * end * tf.vol;
    return { v: Math.max(0, v), at: new Date(now - (1 - t) * tf.hours * 3600000) };
  });
}

export const pointLabel = (tfId, date) =>
  tfId === "1D"
    ? date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : tfId === "1W" || tfId === "1M"
      ? date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
      : date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
