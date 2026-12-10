import { useCallback, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import Header, { PageHeader } from "./components/Header.jsx";
import BalanceCard from "./components/BalanceCard.jsx";
import FilterPills from "./components/FilterPills.jsx";
import IncomeExpense from "./components/IncomeExpense.jsx";
import SubscriptionStack from "./components/SubscriptionStack.jsx";
import TargetSavings from "./components/TargetSavings.jsx";
import StatsGrid from "./components/StatsGrid.jsx";
import InvestingHub from "./components/InvestingHub.jsx";
import InvestmentSheet, { PortfolioSheet } from "./components/InvestmentSheet.jsx";
import { rescale, summarize } from "./portfolio.js";
import BottomNav from "./components/BottomNav.jsx";
import AddMoneySheet from "./components/AddMoneySheet.jsx";
import EditPriceSheet from "./components/EditPriceSheet.jsx";
import AccountPage from "./components/AccountPage.jsx";
import AddSubscriptionSheet, { AddSubButton } from "./components/AddSubscriptionSheet.jsx";
import { MAIN_ID, applyExpense, baselineOf, expensePoolId, mainPool, resolveCategories, resolvePools } from "./budget.js";
import { DEFAULT_PAYDAYS, activeCycle, expensesIn, todayISO, weeklyTrend } from "./cycle.js";
import ExpenseSheet from "./components/ExpenseSheet.jsx";
import CycleSheet from "./components/CycleSheet.jsx";
import PaychecksPage from "./components/PaychecksPage.jsx";
import PaycheckSheet from "./components/PaycheckSheet.jsx";
import { sortPaychecks } from "./paychecks.js";
import GoalSheet, { MonthlySheet } from "./components/GoalSheet.jsx";
import { FILTERS } from "./data.js";
import { money, setCurrency } from "./format.js";
import { useAppState, useThemeEffect } from "./store.js";

// Pills that now live on their own tab jump there instead of filtering Home.
const PILL_TABS = { subs: "subs", targets: "target", investing: "subs" };
const r2 = (n) => Math.round(n * 100) / 100;
/** Moves the Main Account balance (every percent-based pool and category follows it). */
const bumpMain = (pools, delta) => {
  const id = mainPool(pools)?.id;
  return pools.map((p) => (p.id === id ? { ...p, balance: r2((p.balance ?? 0) + delta) } : p));
};
const cycleLabel = (mode) => (mode === "biweekly" ? "Bi-Weekly" : mode === "paycheck" ? "Paycheck" : "Monthly");
const HUB_SEGMENTS = [
  { id: "all", label: "All" },
  { id: "subs", label: "Subscriptions" },
  { id: "investing", label: "Investing" },
];

export default function App() {
  const { state, update, reset, replace } = useAppState();
  const { hidden, theme, profile, subscriptions, goals, monthly, holdings } = state;
  // Percent-based pools/categories resolve against the Main Account Balance.
  const pools = resolvePools(state.pools);
  const categories = resolveCategories(state.categories, state.pools);
  setCurrency(state.currency);
  useThemeEffect(theme);

  const [tab, setTab] = useState("home");
  const [poolId, setPoolId] = useState(pools[0].id);
  const [filter, setFilter] = useState("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [addSubOpen, setAddSubOpen] = useState(false);
  const [hubView, setHubView] = useState("all");
  const [goalEdit, setGoalEdit] = useState(null); // { goal } — goal null = new
  const [monthlyOpen, setMonthlyOpen] = useState(false);
  const [invEdit, setInvEdit] = useState(null); // { holding } — holding null = new
  const [metricsOpen, setMetricsOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expenseEdit, setExpenseEdit] = useState(null); // expense being edited, null = new
  const [cycleOpen, setCycleOpen] = useState(false);
  const [paycheckOpen, setPaycheckOpen] = useState(false);
  const [paycheckEdit, setPaycheckEdit] = useState(null); // paycheck being edited, null = new
  const expenses = state.expenses ?? [];
  // Active budget window (monthly or bi-weekly); spending is only counted inside it.
  const paychecks = sortPaychecks(state.paychecks ?? []);
  const paycheckDates = paychecks.map((p) => p.date);
  const paydays = state.cycle?.paydays ?? DEFAULT_PAYDAYS;
  const win = activeCycle(state.cycle, todayISO(), paycheckDates);
  // In paycheck mode Home shows the budget that was snapshotted for the paycheck we're currently in.
  const activePc = state.cycle?.mode === "paycheck" ? paychecks.find((p) => p.date === win.start) ?? null : null;
  const homeCategories = activePc
    ? categories.map((c) => (c.type === "expense" ? { ...c, amount: activePc.plan?.[c.id] ?? 0 } : c))
    : categories;
  const cycleSpent = Math.round(expensesIn(expenses, win).reduce((s, e) => s + e.amount, 0) * 100) / 100;
  const mainId = mainPool(state.pools)?.id ?? MAIN_ID;
  // Spending per pool inside the active window (legacy expenses without a pool count against Main).
  const poolSpent = {};
  for (const e of expensesIn(expenses, win)) {
    const id = expensePoolId(e, state.pools);
    poolSpent[id] = Math.round(((poolSpent[id] ?? 0) + e.amount) * 100) / 100;
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [tab]);

  const pool = pools.find((p) => p.id === poolId) ?? pools[0];
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const closeEdit = useCallback(() => setEditingSub(null), []);
  const closeAddSub = useCallback(() => setAddSubOpen(false), []);
  const closeGoal = useCallback(() => setGoalEdit(null), []);
  const closeMonthly = useCallback(() => setMonthlyOpen(false), []);
  const closeInv = useCallback(() => setInvEdit(null), []);
  const closeMetrics = useCallback(() => setMetricsOpen(false), []);
  const closeExpense = useCallback(() => {
    setExpenseOpen(false);
    setExpenseEdit(null);
  }, []);
  const closeCycle = useCallback(() => setCycleOpen(false), []);
  const closePaycheck = useCallback(() => {
    setPaycheckOpen(false);
    setPaycheckEdit(null);
  }, []);
  const mainBase = baselineOf(state.pools);
  const setTheme = useCallback((t) => update({ theme: t }), [update]);
  const notify = useCallback((msg) => setToast(msg), []);

  const addMoney = (amount) => {
    update((s) => {
      const base = baselineOf(s.pools);
      return {
        pools: s.pools.map((p) => {
          if (p.id !== pool.id) return p;
          // Percent pools grow their share of the Main Account; dollar pools grow their balance.
          if (p.mode === "percent" && base > 0) return { ...p, pct: Math.round(((p.pct ?? 0) + (amount / base) * 100) * 100) / 100 };
          return { ...p, mode: "amount", balance: Math.round((pool.balance + amount) * 100) / 100 };
        }),
      };
    });
    setSheetOpen(false);
    setToast(`${money(amount)} added to ${pool.label}`);
  };

  // Expenses deduct from the Main Account baseline (which every percent pool/category resolves against)
  // and from the pool they were drawn from. Removing or editing one refunds both in full.
  const poolName = (id) => pools.find((p) => p.id === id)?.label ?? "Main Account";
  const saveExpense = (exp) => {
    const prev = expenseEdit;
    update((s) => {
      const list = s.expenses ?? [];
      const old = prev && list.find((e) => e.id === prev.id);
      let next = s.pools;
      if (old) next = applyExpense(next, { ...old, poolId: expensePoolId(old, next) }, +1);
      next = applyExpense(next, { ...exp, poolId: expensePoolId(exp, next) }, -1);
      return { expenses: old ? list.map((e) => (e.id === exp.id ? exp : e)) : [...list, exp], pools: next };
    });
    setExpenseOpen(false);
    setExpenseEdit(null);
    const isMainPool = exp.poolId === mainId;
    setToast(prev ? `Expense updated · ${money(exp.amount)} from ${poolName(exp.poolId)}` : `${money(exp.amount)} spent${isMainPool ? " from Main Account" : ` from ${poolName(exp.poolId)}`}`);
  };
  const deleteExpense = (exp) => {
    update((s) => ({
      expenses: (s.expenses ?? []).filter((e) => e.id !== exp.id),
      pools: applyExpense(s.pools, { ...exp, poolId: expensePoolId(exp, s.pools) }, +1),
    }));
    setExpenseOpen(false);
    setExpenseEdit(null);
    const pid = expensePoolId(exp, state.pools);
    setToast(`${money(exp.amount)} refunded to Main Account${pid !== mainId ? ` & ${poolName(pid)}` : ""}`);
  };
  const savePaycheck = (pc, prev) => {
    const switching = state.cycle?.mode !== "paycheck";
    update((s) => {
      const list = s.paychecks ?? [];
      const old = prev && list.find((p) => p.id === pc.id);
      let pools = s.pools;
      if (old?.addedToMain) pools = bumpMain(pools, -old.amount);
      if (pc.addedToMain) pools = bumpMain(pools, pc.amount);
      return {
        paychecks: old ? list.map((p) => (p.id === pc.id ? pc : p)) : [...list, pc],
        pools,
        cycle: s.cycle?.mode === "paycheck" ? s.cycle : { ...s.cycle, mode: "paycheck", paydays: s.cycle?.paydays ?? DEFAULT_PAYDAYS },
      };
    });
    closePaycheck();
    setToast(prev ? "Paycheck updated" : `${money(pc.amount)} paycheck logged${switching ? " · Home now follows your paychecks" : ""}`);
  };
  const deletePaycheck = (pc) => {
    update((s) => ({
      paychecks: (s.paychecks ?? []).filter((p) => p.id !== pc.id),
      pools: pc.addedToMain ? bumpMain(s.pools, -pc.amount) : s.pools,
    }));
    closePaycheck();
    setToast("Paycheck deleted");
  };
  const openPaycheck = (pc = null) => {
    setPaycheckEdit(pc);
    setPaycheckOpen(true);
  };
  const openExpense = (exp = null) => {
    setExpenseEdit(exp);
    setExpenseOpen(true);
  };

  const saveSub = (sub) => {
    update((s) => ({ subscriptions: s.subscriptions.map((x) => (x.id === sub.id ? sub : x)) }));
    setEditingSub(null);
    setToast(`${sub.brand} is now ${money(sub.price)}/mo`);
  };
  const addSub = (sub) => {
    update((s) => ({ subscriptions: [...s.subscriptions, sub] }));
    setAddSubOpen(false);
    setToast(`${sub.brand} added`);
  };
  const saveGoal = (goal) => {
    update((s) => {
      const prev = s.goals.find((g) => g.id === goal.id);
      // Money added to (or taken from) an existing goal counts toward this month's savings.
      const delta = prev ? goal.saved - prev.saved : 0;
      const m = s.monthly;
      return {
        goals: prev ? s.goals.map((g) => (g.id === goal.id ? goal : g)) : [...s.goals, goal],
        monthly: delta ? { ...m, saved: Math.max(0, Math.round((m.saved + delta) * 100) / 100), savedTotal: Math.max(0, Math.round((m.savedTotal + delta) * 100) / 100) } : m,
      };
    });
    setToast(goalEdit?.goal ? `${goal.name} updated` : `${goal.name} added`);
    setGoalEdit(null);
  };
  const deleteGoal = (goal) => {
    update((s) => ({ goals: s.goals.filter((g) => g.id !== goal.id) }));
    setGoalEdit(null);
    setToast(`${goal.name} removed`);
  };
  const saveHolding = (h) => {
    const isNew = !invEdit?.holding;
    update((s) => ({ holdings: isNew ? [...s.holdings, h] : s.holdings.map((x) => (x.id === h.id ? h : x)) }));
    setInvEdit(null);
    setToast(isNew ? `${h.ticker} added to portfolio` : `${h.ticker} updated`);
  };
  const deleteHolding = (h) => {
    update((s) => ({ holdings: s.holdings.filter((x) => x.id !== h.id) }));
    setInvEdit(null);
    setToast(`${h.ticker} removed`);
  };
  const removeSub = (sub) => {
    update((s) => ({ subscriptions: s.subscriptions.filter((x) => x.id !== sub.id) }));
    setEditingSub(null);
    setToast(`${sub.brand} removed`);
  };

  const onFilter = (id) => {
    if (PILL_TABS[id]) {
      if (id === "subs" || id === "investing") setHubView(id);
      setTab(PILL_TABS[id]);
    }
    else setFilter(id);
  };
  const visible = (id) => filter === "all" || filter === id;
  const headerProps = { theme, onTheme: setTheme };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-canvas text-ink">
      <main key={tab} className="mx-auto flex w-full max-w-[480px] flex-col gap-6 pb-[calc(8rem+env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        {tab === "home" && (
          <>
            <Header name={profile.name} {...headerProps} />
            <BalanceCard
              pools={pools}
              activeId={pool.id}
              mainId={mainId}
              cycleSpent={cycleSpent}
              poolSpent={poolSpent}
              onSelect={setPoolId}
              onLogExpense={() => openExpense()}
              hidden={hidden}
              onToggleHidden={() => update((s) => ({ hidden: !s.hidden }))}
              onAddMoney={() => setSheetOpen(true)}
            />
            <FilterPills filters={FILTERS} active={filter} onChange={onFilter} />
            <div key={filter} className="flex flex-col gap-8">
              {visible("flow") && (
                <IncomeExpense
                  incomeOverride={activePc ? activePc.amount : null}
                  categories={homeCategories}
                  expenses={expenses}
                  win={win}
                  trend={weeklyTrend(expenses)}
                  hidden={hidden}
                  onLogExpense={() => openExpense()}
                  pools={pools}
                  mainId={mainId}
                  onEditExpense={openExpense}
                  onDeleteExpense={deleteExpense}
                  onEditCycle={() => setCycleOpen(true)}
                />
              )}
            </div>
          </>
        )}

        {tab === "subs" && (
          <>
            <PageHeader title="Subscriptions & Investing" subtitle="Recurring payments & portfolio" {...headerProps} />
            <div className="grid grid-cols-3 gap-1 rounded-full bg-surface p-1 shadow-[0_1px_2px_rgba(14,15,18,0.04)] elevate" role="tablist" aria-label="Hub view">
              {HUB_SEGMENTS.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  role="tab"
                  aria-selected={hubView === seg.id}
                  onClick={() => setHubView(seg.id)}
                  className={`h-10 rounded-full text-[13px] font-semibold transition ${hubView === seg.id ? "glow bg-solid text-on-solid" : "text-muted"}`}
                >
                  {seg.label}
                </button>
              ))}
            </div>
            <div key={hubView} className="flex flex-col gap-8">
              {hubView !== "investing" &&
                (subscriptions.length ? (
                  <SubscriptionStack subs={subscriptions} pools={pools} hidden={hidden} onEdit={setEditingSub} onAdd={() => setAddSubOpen(true)} />
                ) : (
                  <section className="animate-rise">
                    <div className="mb-3 flex items-end justify-between">
                      <h2 className="text-lg font-bold tracking-tight text-ink">Subscriptions</h2>
                      <AddSubButton onClick={() => setAddSubOpen(true)} />
                    </div>
                    <p className="elevate rounded-3xl bg-surface p-6 text-center text-sm text-muted">
                      No active subscriptions yet. Tap “Add Subscription” to track one.
                    </p>
                  </section>
                ))}
              {hubView !== "subs" && (
                <InvestingHub
                  holdings={holdings}
                  base={mainBase}
                  hidden={hidden}
                  onAdd={() => setInvEdit({ holding: null })}
                  onEdit={(h) => setInvEdit({ holding: h })}
                  onEditMetrics={() => setMetricsOpen(true)}
                />
              )}
            </div>
          </>
        )}

        {tab === "target" && (
          <>
            <PageHeader title="Targets" subtitle="Goals, savings & streaks" {...headerProps} />
            <TargetSavings
              goals={goals}
              monthly={monthly}
              pools={pools}
              hidden={hidden}
              onEditGoal={(goal) => setGoalEdit({ goal })}
              onAddGoal={() => setGoalEdit({ goal: null })}
              onEditMonthly={() => setMonthlyOpen(true)}
            />
            <StatsGrid goals={goals} monthly={monthly} hidden={hidden} />
          </>
        )}

        {tab === "paychecks" && (
          <>
            <PageHeader title="Paychecks" subtitle="Budgets, leftovers & month review" {...headerProps} />
            <PaychecksPage
              paychecks={paychecks}
              categories={categories}
              expenses={expenses}
              paydays={paydays}
              hidden={hidden}
              onLog={() => openPaycheck()}
              onEdit={openPaycheck}
            />
          </>
        )}

        {tab === "account" && (
          <>
            <PageHeader title="Account" subtitle="Profile & settings" {...headerProps} />
            <AccountPage state={state} update={update} reset={reset} replace={replace} toast={notify} />
          </>
        )}
      </main>

      <BottomNav active={tab} onChange={setTab} />
      <AddMoneySheet open={sheetOpen} pool={pool} onClose={closeSheet} onConfirm={addMoney} />
      <AddSubscriptionSheet
        open={addSubOpen}
        pools={pools}
        categories={categories}
        onClose={closeAddSub}
        onSave={addSub}
      />
      <GoalSheet
        open={!!goalEdit}
        goal={goalEdit?.goal ?? null}
        pools={pools}
        canDelete={goals.length > 1}
        onClose={closeGoal}
        onSave={saveGoal}
        onDelete={deleteGoal}
      />
      <MonthlySheet
        open={monthlyOpen}
        monthly={monthly}
        onClose={closeMonthly}
        onSave={(m) => {
          update((s) => ({ monthly: { ...s.monthly, ...m } }));
          setMonthlyOpen(false);
          setToast("Monthly savings updated");
        }}
      />
      <InvestmentSheet
        open={!!invEdit}
        holding={invEdit?.holding ?? null}
        base={mainBase}
        onClose={closeInv}
        onSave={saveHolding}
        onDelete={deleteHolding}
      />
      <PortfolioSheet
        open={metricsOpen}
        summary={summarize(holdings)}
        base={mainBase}
        empty={!holdings.length}
        onClose={closeMetrics}
        onSave={(totals) => {
          update((s) => ({ holdings: rescale(s.holdings, totals) }));
          setMetricsOpen(false);
          setToast("Portfolio metrics updated");
        }}
      />
      <ExpenseSheet
        open={expenseOpen}
        expense={expenseEdit}
        categories={categories}
        pools={pools}
        rawPools={state.pools}
        mainId={mainId}
        defaultPoolId={pool.id}
        win={win}
        hidden={hidden}
        onClose={closeExpense}
        onSave={saveExpense}
        onDelete={deleteExpense}
      />
      <PaycheckSheet
        open={paycheckOpen}
        paycheck={paycheckEdit}
        rawCategories={state.categories}
        categories={categories}
        onClose={closePaycheck}
        onSave={savePaycheck}
        onDelete={deletePaycheck}
      />
      <CycleSheet
        open={cycleOpen}
        cycle={state.cycle}
        paycheckDates={paycheckDates}
        onClose={closeCycle}
        onSave={(cycle) => {
          update({ cycle });
          setCycleOpen(false);
          const w = activeCycle(cycle, todayISO(), paycheckDates);
          setToast(`${cycleLabel(cycle.mode)} cycle · ${w.daysLeft} days left`);
        }}
      />
      <EditPriceSheet sub={editingSub} onClose={closeEdit} onSave={saveSub} onRemove={removeSub} />

      <div
        role="status"
        className={`glow fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[60] mx-auto flex w-fit items-center gap-2 rounded-full bg-[#0E0F12] px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition duration-300 dark:bg-surface dark:ring-1 dark:ring-line ${
          toast ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-4 opacity-0"
        }`}
      >
        <CheckCircle2 className="size-4 text-emerald-400" />
        {toast}
      </div>
    </div>
  );
}

