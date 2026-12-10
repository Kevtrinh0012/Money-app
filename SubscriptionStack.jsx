import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, CircleDollarSign, Hand, Info } from "lucide-react";
import { masked, money, splitMoney } from "../format.js";
import { AddSubButton } from "./AddSubscriptionSheet.jsx";

const HOLD_MS = 550;

const PEEK = 58; // visible height of each card behind the front one
const FRONT_H = 236;
const LAYER_STYLES = [
  "bg-royal text-white",
  "bg-sky text-royal-ink",
  "bg-surface text-royal-ink border border-line",
  "bg-mist text-royal-ink/80",
];

export default function SubscriptionStack({ subs, pools = [], hidden, onEdit, onAdd }) {
  const [active, setActive] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [holding, setHolding] = useState(false);
  const start = useRef(null);
  const holdTimer = useRef(null);
  const n = subs.length;
  const total = subs.reduce((s, x) => s + x.price, 0);
  const safeActive = Math.min(active, Math.max(0, n - 1));

  // Bring a newly added subscription to the front of the deck.
  const prevN = useRef(n);
  useEffect(() => {
    if (n > prevN.current) setActive(n - 1);
    prevN.current = n;
  }, [n]);

  const go = (dir) => setActive((a) => (a + dir + n) % n);

  const cancelHold = () => {
    clearTimeout(holdTimer.current);
    setHolding(false);
  };
  useEffect(() => () => clearTimeout(holdTimer.current), []);

  const onDown = (e) => {
    const card = e.target.closest("[data-index]");
    const index = card ? Number(card.dataset.index) : null;
    start.current = { x: e.clientX, y: e.clientY, index, held: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (index === safeActive && onEdit) {
      setHolding(true);
      holdTimer.current = setTimeout(() => {
        if (!start.current) return;
        start.current.held = true;
        setHolding(false);
        setDrag({ x: 0, y: 0 });
        navigator.vibrate?.(12);
        onEdit(subs[safeActive]);
      }, HOLD_MS);
    }
  };
  const onMove = (e) => {
    if (!start.current || start.current.held) return;
    const dy = e.clientY - start.current.y;
    const dx = e.clientX - start.current.x;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) cancelHold();
    else return;
    setDrag(Math.abs(dx) > Math.abs(dy) ? { x: dx * 0.6, y: 0 } : { x: 0, y: dy * 0.45 });
  };
  const onUp = (e) => {
    if (!start.current) return;
    cancelHold();
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    const { index, held } = start.current;
    start.current = null;
    setDrag({ x: 0, y: 0 });
    if (held) return;
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
      if (index !== null && index !== safeActive) setActive(index);
      return;
    }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    else if (dy < -40) go(1);
    else if (dy > 40) go(-1);
  };

  const height = (n - 1) * PEEK + FRONT_H;

  return (
    <section className="animate-rise">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight text-ink">Subscriptions</h2>
        {onAdd && <AddSubButton onClick={onAdd} />}
      </div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[13px] text-muted">{n} active · {hidden ? masked() : money(total)}/mo</p>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous subscription" onClick={() => go(-1)} className="grid size-10 place-items-center rounded-full border border-line bg-surface text-ink transition hover:border-ink/20 active:scale-90">
            <ChevronLeft className="size-5" strokeWidth={2} />
          </button>
          <button type="button" aria-label="Next subscription" onClick={() => go(1)} className="glow grid size-10 place-items-center rounded-full bg-solid text-on-solid transition hover:opacity-90 active:scale-90">
            <ChevronRight className="size-5" strokeWidth={2} />
          </button>
        </div>
      </div>

      <div
        className="relative touch-pan-y select-none rounded-3xl [-webkit-touch-callout:none] outline-none focus-visible:ring-2 focus-visible:ring-royal focus-visible:ring-offset-4 focus-visible:ring-offset-canvas"
        style={{ height }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          cancelHold();
          start.current = null;
          setDrag({ x: 0, y: 0 });
        }}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && onEdit && subs[safeActive]) { e.preventDefault(); onEdit(subs[safeActive]); }
          if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); go(1); }
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); go(-1); }
        }}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Subscriptions. Swipe sideways, tap a card, or use arrow keys to cycle. Hold the front card or press Enter to edit its price."
      >
        {subs.map((sub, i) => {
          const depth = (i - safeActive + n) % n; // 0 = front
          const top = (n - 1 - depth) * PEEK;
          const front = depth === 0;
          const { whole, cents } = splitMoney(sub.price);
          return (
            <article
              key={sub.id}
              data-index={i}
              aria-hidden={!front}
              className={`absolute inset-x-0 rounded-3xl px-6 transition-[transform,background-color,color,box-shadow] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${LAYER_STYLES[Math.min(depth, LAYER_STYLES.length - 1)]} ${
                front ? "glow cursor-grab shadow-[0_24px_40px_-20px_rgba(27,44,193,0.7)] active:cursor-grabbing" : "cursor-pointer"
              }`}
              style={{
                height: FRONT_H,
                zIndex: n - depth,
                transitionDuration: front && (drag.x || drag.y) ? "0ms" : front && holding ? `${HOLD_MS}ms` : undefined,
                transform: front
                  ? `translate(${drag.x}px, ${top + drag.y}px) rotate(${drag.x * 0.03}deg) scale(${holding ? 0.965 : 1})`
                  : `translateY(${top}px) scale(${1 - depth * 0.02})`,
              }}
            >
              <div className="flex h-[58px] items-center justify-between">
                <h3 className={`font-bold tracking-tight ${front ? "text-xl" : "text-lg"}`}>{sub.brand}</h3>
                <span className={`text-sm font-semibold ${front ? "text-white/80" : ""}`}>{sub.plan}</span>
              </div>

              <div className={`transition-opacity duration-300 ${front ? "opacity-100 delay-150" : "opacity-0"}`}>
                <p className="mt-3 text-center">
                  {hidden ? (
                    <span className="text-[52px] font-extrabold leading-none tracking-tight">{masked(2)}.••</span>
                  ) : (
                    <>
                      <span className="text-[56px] font-extrabold leading-none tracking-tighter">{whole}</span>
                      {cents && <span className="text-3xl font-bold text-white/60">.{cents}</span>}
                    </>
                  )}
                </p>
                <p className="mt-2 text-center text-xs font-medium uppercase tracking-[0.14em] text-white/55">{sub.due}</p>
                <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-[13px]">
                  <span className="flex items-center gap-1.5 text-white/85">
                    {sub.pending > 0 ? (
                      <>
                        Pending <CircleDollarSign className="size-4" strokeWidth={1.8} /> -{money(sub.pending)}
                        <Info className="size-3.5 text-white/60" strokeWidth={2} />
                      </>
                    ) : (
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-semibold">Paid up</span>
                    )}
                  </span>
                  <span className="font-semibold tracking-wider">
                    {sub.poolId && pools.some((p) => p.id === sub.poolId) ? pools.find((p) => p.id === sub.poolId).label : `•••• ${sub.digits}`}
                  </span>
                </div>
              </div>
              {front && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-2.5 h-1 overflow-hidden rounded-full bg-white/10">
                  <span
                    className="block h-full rounded-full bg-white/80 ease-linear"
                    style={{ width: holding ? "100%" : "0%", transition: holding ? `width ${HOLD_MS}ms linear` : "width 150ms ease-out" }}
                  />
                </span>
              )}
            </article>
          );
        })}
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs font-medium text-muted">
        <Hand className="size-3.5" strokeWidth={2} /> Hold the front card to edit its price
      </p>

      <div className="mt-3 flex justify-center gap-1.5">
        {subs.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Show ${s.brand}`}
            aria-current={i === safeActive}
            onClick={() => setActive(i)}
            className={`h-1.5 rounded-full transition-all duration-500 ${i === safeActive ? "w-6 bg-royal" : "w-1.5 bg-ink/15 hover:bg-ink/30"}`}
          />
        ))}
      </div>
    </section>
  );
}
