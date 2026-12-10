import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DEFAULTS } from "./data.js";

const KEY = "money:state:v1";
const LEGACY_HIDE_KEY = "money:hide-balance";
const fresh = () => structuredClone(DEFAULTS);

function load() {
  const base = fresh();
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch {}
  let state = base;
  if (saved && typeof saved === "object") {
    state = {
      ...base,
      ...saved,
      profile: { ...base.profile, ...saved.profile },
      security: { ...base.security, ...saved.security },
      monthly: { ...base.monthly, ...saved.monthly },
      cycle: { ...base.cycle, ...saved.cycle },
      // Existing users start with an empty expense log rather than the demo entries.
      // Older entries predate pool linking; they were only ever deducted from the Main Account.
      expenses: Array.isArray(saved.expenses) ? saved.expenses.map((e) => (e && !e.poolId ? { ...e, poolId: "main" } : e)) : [],
    };
    if (!Array.isArray(state.paychecks)) state.paychecks = [];
    for (const k of ["pools", "categories", "subscriptions", "goals", "holdings"]) {
      if (!Array.isArray(state[k]) || (k === "pools" && !state[k].length)) state[k] = base[k];
    }
  } else {
    try {
      state.hidden = localStorage.getItem(LEGACY_HIDE_KEY) === "1";
    } catch {}
  }
  if (state.security.hideOnLaunch) state.hidden = true;
  return state;
}

export const uid = () => Math.random().toString(36).slice(2, 9);

export function useAppState() {
  const [state, setState] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const update = useCallback((patch) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);

  const reset = useCallback(() => {
    // Keep the current appearance; everything else goes back to factory values.
    setState((s) => ({ ...fresh(), theme: s.theme }));
  }, []);

  const replace = useCallback((next) => setState(next), []);

  return { state, update, reset, replace };
}

/** Applies the theme class to <html> and cross-fades colours on change. */
export function useThemeEffect(theme) {
  const first = useRef(true);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      root.classList.toggle("dark", theme === "dark");
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0F172A" : "#F5F6F8");
    };
    if (first.current) {
      first.current = false;
      apply();
      return;
    }
    root.classList.add("theme-anim");
    apply();
    const t = setTimeout(() => root.classList.remove("theme-anim"), 520);
    return () => clearTimeout(t);
  }, [theme]);
}

export function exportJSON(state) {
  const data = { app: "money", version: 1, exportedAt: new Date().toISOString(), ...state };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `money-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Turns a parsed backup/saved object into a full state, like load() does. */
function normalize(data) {
  const base = fresh();
  const { app: _a, exportedAt: _e, version: _v, ...rest } = data;
  const state = {
    ...base,
    ...rest,
    profile: { ...base.profile, ...rest.profile },
    security: { ...base.security, ...rest.security },
    monthly: { ...base.monthly, ...rest.monthly },
    cycle: { ...base.cycle, ...rest.cycle },
  };
  for (const k of ["subscriptions", "goals", "holdings", "expenses", "paychecks"]) if (!Array.isArray(state[k])) state[k] = [];
  state.expenses = state.expenses.map((e) => (e && !e.poolId ? { ...e, poolId: "main" } : e));
  return state;
}

/** Reads a backup file; throws if it isn't one. */
export async function importJSON(file) {
  const data = JSON.parse(await file.text());
  if (!data || typeof data !== "object" || !Array.isArray(data.pools) || !data.pools.length || !Array.isArray(data.categories)) {
    throw new Error("Not a Money backup file");
  }
  return normalize(data);
}

/** A copy of your data saved by an earlier update (if any), so it can be restored. */
export function readPreUpdateData() {
  try {
    const raw = localStorage.getItem(KEY + ":premigration");
    const data = raw && JSON.parse(raw);
    return data && Array.isArray(data.pools) ? normalize(data) : null;
  } catch {
    return null;
  }
}
