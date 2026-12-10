import { useEffect, useRef, useState } from "react";
import { CalendarClock, Flame, Hand, Layers, PiggyBank, Plane, Plus, ShieldCheck, Laptop, Target } from "lucide-react";
import { HoldBar, daysUntil, useHold } from "../useHold.jsx";
import { masked, money } from "../format.js";

const GOAL_ICONS = { vietnam: Plane, emergency: ShieldCheck, laptop: Laptop };

export const streakOf = (monthly) => monthly.streak + (monthly.saved >= monthly.goal ? 1 : 0);

function GoalChip({ g, on, onSelect, onEdit }) {
  const Icon = GOAL_ICONS[g.id] ?? Target;
  const { holding, handlers } = useHold(() => onEdit(g), () => onSelect(g.id));
  return (
    <button
      type="button"
      {...handlers}
      aria-pressed={on}
      aria-description="Hold to edit"
      className={`flex shrink-0 select-none items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-[13px] font-semibold transition [-webkit-touch-callout:none] active:scale-95 ${
        on ? "bg-surface text-ink shadow-[0_1px_2px_rgba(14,15,18,0.06)] ring-1 ring-ink" : "bg-surface/60 text-ink/60 hover:bg-surface"
      } ${holding ? "scale-95 duration-500" : ""}`}
    >
      <span className={`grid size-7 place-items-center rounded-full transition ${on ? "glow-soft bg-royal text-white" : "bg-canvas text-ink/60"}`}>
        <Icon className="size-3.5" strokeWidth={2} />
      </span>
      {g.name}
    </button>
  );
}

export default function TargetSavings({ goals, monthly, pools = [], hidden, onEditGoal, onAddGoal, onEditMonthly }) {
  const [goalId, setGoalId] = useState(goals[0]?.id);
  // Select a newly added goal; fall back if the selected one was removed.
  const prevN = useRef(goals.length);
  useEffect(() => {
    if (goals.length > prevN.current) setGoalId(goals[goals.length - 1].id);
    prevN.current = goals.length;
  }, [goals]);
  const goal = goals.find((g) => g.id === goalId) ?? goals[0];
  const goalHold = useHold(() => goal && onEditGoal(goal));
  const monthHold = useHold(() => onEditMonthly());
  const streak = streakOf(monthly);
  const monthPct = Math.min(100, (monthly.saved / monthly.goal) * 100);
  const show = (n) => (hidden ? masked() : money(n));
  const milestones = [25, 50, 75, 100];

  if (!goal) {
    return (
      <section className="animate-rise">
        <SectionHead count={0} onAdd={onAddGoal} />
        <p className="elevate rounded-3xl bg-surface p-6 text-center text-sm text-muted">No goals yet. Tap “Add Goal” to create one.</p>
      </section>
    );
  }
  const pct = goal.target > 0 ? Math.min(100, Math.max(0, Math.round((goal.saved / goal.target) * 100))) : 0;
  const remaining = Math.max(0, goal.target - goal.saved);
  const daysLeft = daysUntil(goal.deadline);
  const perDay = daysLeft ? remaining / daysLeft : remaining;
  const linked = pools.find((p) => p.id === goal.poolId);

  return (
    <section className="animate-rise">
      <SectionHead count={goals.length} onAdd={onAddGoal} />

      <div className="no-scrollbar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5">
        {goals.map((g) => (
          <GoalChip key={g.id} g={g} on={g.id === goal.id} onSelect={setGoalId} onEdit={onEditGoal} />
        ))}
      </div>

      {/* Goal target status — hold to edit */}
      <div
        {...goalHold.handlers}
        role="button"
        tabIndex={0}
        aria-label={`${goal.name}: ${pct}% saved. Hold or press Enter to edit.`}
        className={`elevate relative cursor-pointer select-none rounded-3xl bg-surface p-5 shadow-[0_1px_2px_rgba(14,15,18,0.04)] outline-none transition-transform [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-royal ${goalHold.holding ? "scale-[0.98] duration-500" : "duration-200"}`}
      >
        <div className="flex items-center justify-between gap-4">
          <div key={goal.id} className="animate-digits min-w-0">
            <p className="text-[15px] font-semibold text-ink">
              {100 - pct}% left <span className="font-normal text-muted">of {show(goal.target)} target</span>
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
              <CalendarClock className="size-3.5" strokeWidth={2} />
              {daysLeft == null
                ? "No deadline"
                : `${daysLeft} days left (${hidden ? masked(2) : money(perDay).replace(/\.00$/, "")}/day)`}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
              <Layers className="size-3.5" strokeWidth={2} />
              {linked ? linked.label : "No pool linked"}
            </p>
          </div>
          <div className="relative grid size-14 shrink-0 place-items-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
              <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="4" className="stroke-sky" />
              <circle
                cx="18" cy="18" r="15.5" fill="none" strokeWidth="4" strokeLinecap="round"
                strokeDasharray={`${(pct / 100) * 97.4} 97.4`}
                className="stroke-royal transition-[stroke-dasharray] duration-700 ease-out"
              />
            </svg>
            <span className="text-xs font-bold text-ink">{pct}%</span>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-sky">
          <div className="h-full rounded-full bg-royal transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted">
          <span>{show(goal.saved)} saved</span>
          <span>{show(remaining)} to go</span>
        </div>
        <HoldBar holding={goalHold.holding} />
      </div>

      {/* Monthly savings */}
      <div
        {...monthHold.handlers}
        role="button"
        tabIndex={0}
        aria-label="Monthly savings progress. Hold or press Enter to edit."
        className={`elevate mt-3 cursor-pointer select-none overflow-hidden rounded-3xl bg-surface shadow-[0_1px_2px_rgba(14,15,18,0.04)] outline-none transition-transform [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-royal ${monthHold.holding ? "scale-[0.98] duration-500" : "duration-200"}`}
      >
        <div className="relative p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">Total savings this month</p>
            <span className="grid size-9 place-items-center rounded-full bg-canvas text-ink">
              <PiggyBank className="size-4" strokeWidth={1.8} />
            </span>
          </div>
          <p className="mt-1 text-[40px] font-extrabold leading-none tracking-tight text-ink">{show(monthly.saved)}</p>
          <p className="mt-1.5 text-sm text-muted">out of {show(monthly.goal)}</p>

          <div className="relative mt-6 h-3 rounded-full bg-sky">
            <div className="h-full rounded-full bg-royal/90 transition-[width] duration-700" style={{ width: `${monthPct}%` }} />
            {milestones.map((m) => (
              <span
                key={m}
                className={`absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${m <= monthPct ? "bg-white" : "bg-royal/40"}`}
                style={{ left: `${Math.min(m, 97)}%` }}
              />
            ))}
          </div>
          <div className="mt-3 flex justify-between text-sm">
            <span className="text-muted">Your progress</span>
            <span className="font-semibold text-ink">{show(Math.max(0, monthly.goal - monthly.saved))} left</span>
          </div>
          <HoldBar holding={monthHold.holding} />
        </div>
        <div className="flex items-center justify-between bg-royal px-5 py-3.5 text-sm text-white dark:shadow-[0_-12px_30px_-10px_rgba(61,91,255,0.6)]">
          <span>
            You saved <span className="font-bold">{show(monthly.savedTotal)}</span> this month
          </span>
          <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold">
            <Flame className="size-3.5 fill-orange-400 text-orange-400" /> x{streak}
          </span>
        </div>
      </div>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs font-medium text-muted">
        <Hand className="size-3.5" strokeWidth={2} /> Hold a goal or progress card to edit it
      </p>
    </section>
  );
}

function SectionHead({ count, onAdd }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-lg font-bold tracking-tight text-ink">Target & Savings</h2>
        <p className="text-[13px] text-muted">{count} {count === 1 ? "goal" : "goals"}</p>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="glow flex h-10 shrink-0 items-center gap-1 rounded-full bg-solid pl-3 pr-4 text-[13px] font-semibold text-on-solid transition hover:opacity-90 active:scale-95"
      >
        <Plus className="size-4" strokeWidth={2.4} /> Add Goal
      </button>
    </div>
  );
}
