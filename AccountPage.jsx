import { useRef, useState } from "react";
import {
  BadgeCheck, Camera, ChevronRight, Download, EyeOff, Layers, Mail, Moon, Palette, Pencil, Plus, RotateCcw,
  ScanFace, ShieldCheck, Sun, Tags, Trash2, Upload, Wallet,
} from "lucide-react";
import Sheet, { Field, Swatches, cleanAmount, inputCls, primaryBtn } from "./Sheet.jsx";
import Switch from "./Switch.jsx";
import { CURRENCIES, masked, money, sym } from "../format.js";
import { PALETTE } from "../data.js";
import { exportJSON, importJSON, readPreUpdateData, uid } from "../store.js";
import { baselineOf, fmtPct, mainPool, pctOf, resolveCategories, resolvePools } from "../budget.js";
import { isSaving } from "../paychecks.js";

const card = "elevate rounded-3xl bg-surface shadow-[0_1px_2px_rgba(14,15,18,0.04)]";

export const initialsOf = (p) =>
  (p.initials || p.name.split(/\s+/).map((w) => w[0]).join("")).slice(0, 2).toUpperCase() || "?";

function Section({ title, Icon, action, children }) {
  return (
    <section className="animate-rise">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink">
          <Icon className="size-[18px] text-royal-ink" strokeWidth={2} />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Row({ children, onClick, last }) {
  const Cmp = onClick ? "button" : "div";
  return (
    <Cmp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${onClick ? "active:bg-canvas" : ""} ${last ? "" : "border-b border-line"}`}
    >
      {children}
    </Cmp>
  );
}

function AddButton({ onClick, label }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="glow flex h-9 items-center gap-1 rounded-full bg-solid pl-2.5 pr-3.5 text-[13px] font-semibold text-on-solid transition active:scale-95">
      <Plus className="size-4" strokeWidth={2.4} /> Add
    </button>
  );
}

const round1 = (n) => Math.round(n * 10) / 10;

/** [$] Dollar View / [%] Percentage View switch. */
export function UnitToggle({ value, onChange, size = "sm" }) {
  const opts = [
    { id: "amount", short: "$", label: "Dollar View" },
    { id: "percent", short: "%", label: "Percentage View" },
  ];
  return (
    <div className="flex shrink-0 gap-0.5 rounded-full bg-canvas p-0.5" role="radiogroup" aria-label="Value mode">
      {opts.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.label}
            onClick={() => onChange(o.id)}
            className={`flex items-center gap-1 rounded-full font-semibold transition active:scale-95 ${size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]"} ${
              on ? "glow bg-solid text-on-solid" : "text-muted"
            }`}
          >
            <span className="font-bold">[{o.short}]</span>
            <span className={size === "sm" ? "hidden min-[400px]:inline" : ""}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Instant badge showing the other unit, recalculated from the Main Account Balance. */
function LivePreview({ isMainPool, percentMode, amount, base }) {
  let text;
  if (isMainPool) text = "Baseline · 100% for all percent-based pools & categories";
  else if (!Number.isFinite(amount)) text = percentMode ? "Enter a percentage of the Main Account" : "Enter an amount";
  else if (percentMode) text = `(${money((amount / 100) * base)} equivalent)`;
  else text = base > 0 ? `(${fmtPct(pctOf(amount, base))} of Main Account)` : "(Main Account is empty)";
  return (
    <span aria-live="polite" className="mt-2 inline-flex rounded-full bg-sky px-2.5 py-1 text-xs font-semibold text-royal-ink">
      {text}
    </span>
  );
}

/** Top bar of each manager card: baseline + list view switch. */
function ViewBar({ view, onView, base, hidden }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-muted">Main Account baseline</span>
        <span className="block truncate text-sm font-bold text-ink">{hidden ? masked() : money(base)} = 100%</span>
      </span>
      <UnitToggle value={view} onChange={onView} />
    </div>
  );
}

/* ---------- Editors ---------- */

function ProfileSheet({ open, profile, onClose, onSave }) {
  const [draft, setDraft] = useState(profile);
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setDraft(profile);
  }
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }));

  const onPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      // Downscale to keep local storage small
      const c = document.createElement("canvas");
      const s = 160;
      c.width = c.height = s;
      const r = Math.max(s / img.width, s / img.height);
      c.getContext("2d").drawImage(img, (s - img.width * r) / 2, (s - img.height * r) / 2, img.width * r, img.height * r);
      set("photo")(c.toDataURL("image/jpeg", 0.85));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
    e.target.value = "";
  };

  return (
    <Sheet open={open} onClose={onClose} title="Edit profile" subtitle="Avatar, name and email">
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...draft, name: draft.name.trim() || profile.name, email: draft.email.trim() });
        }}
      >
        <div className="flex items-center gap-4">
          <Avatar profile={draft} size="size-20 text-2xl" />
          <div className="flex flex-col gap-2">
            <label className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-line px-3.5 text-[13px] font-semibold text-ink transition active:scale-95">
              <Camera className="size-4" strokeWidth={2} /> Upload photo
              <input type="file" accept="image/*" onChange={onPhoto} className="sr-only" />
            </label>
            {draft.photo && (
              <button type="button" onClick={() => set("photo")(null)} className="h-9 rounded-full px-3.5 text-left text-[13px] font-semibold text-rose-500">
                Use initials instead
              </button>
            )}
          </div>
        </div>
        <Field label="Initials" hint="Leave blank to use your name">
          <input value={draft.initials} maxLength={2} onChange={(e) => set("initials")(e.target.value.toUpperCase())} placeholder={initialsOf({ ...draft, initials: "" })} className={inputCls} />
        </Field>
        <Field label="Avatar colour">
          <Swatches value={draft.color} onChange={set("color")} options={PALETTE} />
        </Field>
        <Field label="Name">
          <input value={draft.name} maxLength={24} onChange={(e) => set("name")(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Email">
          <input type="email" value={draft.email} onChange={(e) => set("email")(e.target.value)} className={inputCls} />
        </Field>
        <button type="submit" className={primaryBtn}>Save profile</button>
      </form>
    </Sheet>
  );
}

function ItemSheet({ kind, item, base, isMainPool, onClose, onSave, onDelete, canDelete }) {
  // kind: "category" | "pool"
  const open = !!item;
  const [draft, setDraft] = useState(null);
  const [lastItem, setLastItem] = useState(null);
  if (item !== lastItem) {
    setLastItem(item);
    if (item) {
      const dollars = kind === "pool" ? item.balance : item.amount;
      const mode = !isMainPool && item.mode === "percent" ? "percent" : "amount";
      const pct = item.pct ?? pctOf(dollars, base) ?? 0;
      setDraft({ ...item, mode, amountText: String(mode === "percent" ? round1(pct) : dollars) });
    }
  }
  const d = draft || {};
  const set = (k) => (v) => setDraft((x) => ({ ...x, [k]: v }));
  const name = kind === "pool" ? d.label : d.name;
  const amount = parseFloat(d.amountText);
  const valid = (name || "").trim() && Number.isFinite(amount) && amount >= 0;
  const percentMode = d.mode === "percent";
  const switchMode = (mode) => {
    if (mode === d.mode) return;
    // Carry the current value across so switching never loses the user's number.
    let text = d.amountText;
    if (Number.isFinite(amount)) {
      text = mode === "percent" ? String(round1(pctOf(amount, base) ?? 0)) : String(Math.round(((amount / 100) * base) * 100) / 100);
    }
    setDraft((x) => ({ ...x, mode, amountText: text }));
  };
  const isNew = item?.isNew;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${isNew ? "New" : "Edit"} ${kind === "pool" ? "budget pool" : "category"}`}
      subtitle={kind === "pool" ? "Shown in the balance switcher on Home" : "Feeds Income & Expense on Home"}
    >
      {draft && (
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            const { amountText, isNew: _n, ...rest } = d;
            const value = Math.round(amount * 100) / 100;
            const field = kind === "pool" ? "balance" : "amount";
            const money$ = percentMode ? Math.round(((value / 100) * base) * 100) / 100 : value;
            const saved = { ...rest, mode: percentMode ? "percent" : "amount", [field]: money$ };
            if (percentMode) saved.pct = value;
            else delete saved.pct;
            onSave(kind === "pool" ? { ...saved, label: rest.label.trim() } : { ...saved, name: rest.name.trim() });
          }}
        >
          {kind === "category" && (
            <div className="grid grid-cols-2 gap-1 rounded-full bg-canvas p-1" role="radiogroup" aria-label="Type">
              {["expense", "income"].map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={d.type === t}
                  onClick={() => set("type")(t)}
                  className={`h-10 rounded-full text-sm font-semibold capitalize transition ${d.type === t ? "glow bg-solid text-on-solid" : "text-muted"}`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          <Field label="Name">
            <input
              value={name}
              maxLength={24}
              autoFocus={isNew}
              onChange={(e) => set(kind === "pool" ? "label" : "name")(e.target.value)}
              placeholder={kind === "pool" ? "e.g. Travel Pool" : "e.g. Groceries"}
              className={inputCls}
            />
          </Field>
          {kind === "category" && d.type === "expense" && (
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-canvas px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Counts as saving</p>
                <p className="text-xs text-muted">Listed under Saving & investing in the Month review.</p>
              </div>
              <Switch checked={d.saving ?? isSaving(d)} onChange={(v) => set("saving")(v)} label="Counts as saving" />
            </div>
          )}
          {kind === "pool" && (
            <Field label="Description">
              <input value={d.note} maxLength={36} onChange={(e) => set("note")(e.target.value)} placeholder="What it's for" className={inputCls} />
            </Field>
          )}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <span className="text-[13px] font-semibold text-muted">
                {isMainPool ? "Main Account Balance" : kind === "pool" ? "Balance" : d.type === "expense" ? "Budget per cycle" : "Amount per cycle"}
              </span>
              {!isMainPool && <UnitToggle value={d.mode} onChange={switchMode} />}
            </div>
            <div className="relative">
              {percentMode ? (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-semibold text-muted">%</span>
              ) : (
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">{sym()}</span>
              )}
              <input
                inputMode="decimal"
                aria-label={percentMode ? "Percentage of Main Account" : "Dollar amount"}
                value={d.amountText}
                onChange={(e) => set("amountText")(cleanAmount(e.target.value))}
                className={`${inputCls} ${percentMode ? "pr-10" : "pl-9"}`}
              />
            </div>
            <LivePreview isMainPool={isMainPool} percentMode={percentMode} amount={amount} base={base} />
          </div>
          <Field label="Colour">
            <Swatches value={kind === "pool" ? d.dot : d.color} onChange={set(kind === "pool" ? "dot" : "color")} options={PALETTE} />
          </Field>
          <button type="submit" disabled={!valid} className={primaryBtn}>
            {isNew ? "Add" : "Save changes"}
          </button>
          {!isNew && (
            <button
              type="button"
              disabled={!canDelete}
              onClick={() => onDelete(item)}
              className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-rose-500 transition active:scale-[0.98] disabled:text-muted"
            >
              <Trash2 className="size-4" strokeWidth={2} />
              {canDelete ? "Remove" : isMainPool ? "Main Account is your baseline" : "You need at least one pool"}
            </button>
          )}
        </form>
      )}
    </Sheet>
  );
}

function ConfirmSheet({ open, onClose, onConfirm }) {
  return (
    <Sheet open={open} onClose={onClose} title="Reset everything?" subtitle="Pools, categories, subscriptions and profile">
      <p className="mt-4 rounded-2xl bg-canvas px-4 py-3 text-sm text-muted">
        All values go back to their defaults. Your theme stays as it is. Export a backup first if you want to keep your changes.
      </p>
      <button type="button" onClick={onConfirm} className="mt-5 h-14 w-full rounded-full bg-rose-500 text-[15px] font-semibold text-white transition active:scale-[0.98]">
        Reset all values
      </button>
      <button type="button" onClick={onClose} className="mt-2 h-12 w-full rounded-full text-sm font-semibold text-ink">
        Keep my data
      </button>
    </Sheet>
  );
}

/* ---------- Page ---------- */

export function Avatar({ profile, size = "size-16 text-xl" }) {
  return profile.photo ? (
    <img src={profile.photo} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${size} grid shrink-0 place-items-center rounded-full font-bold text-white ${profile.color} ${profile.color === "bg-sky" ? "text-royal-ink" : ""} ${profile.color === "bg-ink" ? "text-canvas" : ""}`}>
      {initialsOf(profile)}
    </span>
  );
}

export default function AccountPage({ state, update, reset, replace, toast }) {
  const fileRef = useRef(null);
  const [pendingImport, setPendingImport] = useState(null);
  const preUpdate = readPreUpdateData();
  const { profile, theme, currency, security, hidden } = state;
  // Raw items keep their mode/pct; resolved ones carry live dollar values from the Main Account baseline.
  const pools = resolvePools(state.pools);
  const categories = resolveCategories(state.categories, state.pools);
  const base = baselineOf(state.pools);
  const mainId = mainPool(state.pools)?.id;
  const [catView, setCatView] = useState("amount");
  const [poolView, setPoolView] = useState("amount");
  const raw = (kind, item) => (kind === "pool" ? state.pools : state.categories).find((x) => x.id === item.id) ?? item;
  const showIn = (view, n, isBase) => (view === "percent" ? (isBase ? "100%" : fmtPct(pctOf(n, base))) : show(n));
  const [profileOpen, setProfileOpen] = useState(false);
  const [editing, setEditing] = useState(null); // { kind, item }
  const [confirmReset, setConfirmReset] = useState(false);
  const [catType, setCatType] = useState("expense");
  const show = (n) => (hidden ? masked() : money(n));

  const saveItem = (kind, item) => {
    const key = kind === "pool" ? "pools" : "categories";
    // A dollar balance typed in by hand already reflects spending, so drop any percent-pool draw-down.
    if (kind === "pool" && item.mode !== "percent") delete item.drawn;
    update((s) => {
      const list = s[key];
      const exists = list.some((x) => x.id === item.id);
      return { [key]: exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item] };
    });
    setEditing(null);
    toast(`${kind === "pool" ? item.label : item.name} saved`);
  };
  const deleteItem = (kind, item) => {
    const key = kind === "pool" ? "pools" : "categories";
    update((s) => ({ [key]: s[key].filter((x) => x.id !== item.id) }));
    setEditing(null);
    toast(`${kind === "pool" ? item.label : item.name} removed`);
  };

  const newCategory = () =>
    setEditing({ kind: "category", item: { id: uid(), name: "", type: catType, amount: 0, color: PALETTE[categories.length % PALETTE.length], isNew: true } });
  const newPool = () =>
    setEditing({ kind: "pool", item: { id: uid(), label: "", note: "", balance: 0, dot: PALETTE[pools.length % PALETTE.length], isNew: true } });

  const shownCats = categories.filter((c) => c.type === catType);

  return (
    <>
      {/* Profile */}
      <section className={`${card} animate-rise p-5`}>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => setProfileOpen(true)} aria-label="Edit avatar" className="relative shrink-0 transition active:scale-95">
            <Avatar profile={profile} />
            <span className="glow absolute -bottom-0.5 -right-0.5 grid size-7 place-items-center rounded-full bg-solid text-on-solid ring-[3px] ring-surface">
              <Pencil className="size-3.5" strokeWidth={2.2} />
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-bold tracking-tight text-ink">{profile.name}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-muted">
              <Mail className="size-3.5 shrink-0" strokeWidth={2} />
              <span className="truncate">{profile.email || "Add an email"}</span>
            </p>
            <span className="glow-soft mt-2 inline-flex items-center gap-1 rounded-full bg-royal px-2.5 py-1 text-xs font-bold text-white">
              <BadgeCheck className="size-3.5" strokeWidth={2.4} /> {profile.plan}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setProfileOpen(true)}
          className="mt-4 h-11 w-full rounded-full bg-canvas text-sm font-semibold text-ink transition active:scale-[0.98]"
        >
          Edit profile
        </button>
      </section>

      {/* Appearance */}
      <Section title="Appearance" Icon={Palette}>
        <div className={`${card} p-1.5`}>
          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Theme">
            {[
              { id: "light", label: "Light", Icon: Sun },
              { id: "dark", label: "Dark", Icon: Moon },
            ].map(({ id, label, Icon }) => {
              const on = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => update({ theme: id })}
                  className={`flex flex-col items-start gap-3 rounded-[1.25rem] p-3.5 text-left transition active:scale-[0.98] ${on ? "bg-canvas ring-2 ring-royal" : ""}`}
                >
                  <span className={`flex h-14 w-full items-end gap-1 overflow-hidden rounded-xl p-2 ${id === "dark" ? "bg-[#0F172A]" : "bg-[#F5F6F8] ring-1 ring-[#E7E9ED]"}`} aria-hidden="true">
                    <span className={`h-full flex-1 rounded-md ${id === "dark" ? "bg-[#1E293B]" : "bg-white"}`} />
                    <span className={`h-2/3 w-4 rounded-md ${id === "dark" ? "bg-[#4361FF] shadow-[0_0_10px_rgba(67,97,255,0.8)]" : "bg-[#1B2CC1]"}`} />
                  </span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Icon className="size-4" strokeWidth={2} /> {label}
                  </span>
                </button>
              );
            })}
          </div>
          <Row last>
            <Moon className="size-5 text-muted" strokeWidth={1.8} />
            <span className="flex-1 text-[15px] font-medium text-ink">Dark mode</span>
            <Switch checked={theme === "dark"} onChange={(v) => update({ theme: v ? "dark" : "light" })} label="Dark mode" />
          </Row>
        </div>
      </Section>

      {/* Currency */}
      <Section title="Currency & Formatting" Icon={Wallet}>
        <div className={`${card} p-4`}>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Default currency">
            {CURRENCIES.map((c) => {
              const on = c.code === currency;
              return (
                <button
                  key={c.code}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={c.label}
                  onClick={() => update({ currency: c.code })}
                  className={`flex flex-col items-center rounded-2xl border py-3 transition active:scale-95 ${on ? "glow border-solid bg-solid text-on-solid" : "border-line text-ink"}`}
                >
                  <span className="text-xl font-bold">{c.symbol}</span>
                  <span className={`text-[11px] font-semibold ${on ? "text-on-solid/70" : "text-muted"}`}>{c.code}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 rounded-2xl bg-canvas px-3.5 py-2.5 text-[13px] text-muted">
            Preview <span className="font-semibold text-ink">{money(1537.86)}</span>
          </p>
        </div>
      </Section>

      {/* Categories */}
      <Section title="Categories" Icon={Tags} action={<AddButton onClick={newCategory} label="Add category" />}>
        <div className={`${card} overflow-hidden`}>
          <ViewBar view={catView} onView={setCatView} base={base} hidden={hidden} />
          <div className="p-1.5">
            <div className="grid grid-cols-2 gap-1 rounded-full bg-canvas p-1" role="tablist">
              {["expense", "income"].map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={catType === t}
                  onClick={() => setCatType(t)}
                  className={`h-9 rounded-full text-[13px] font-semibold capitalize transition ${catType === t ? "bg-surface text-ink shadow-[0_1px_3px_rgba(14,15,18,0.12)]" : "text-muted"}`}
                >
                  {t} · {categories.filter((c) => c.type === t).length}
                </button>
              ))}
            </div>
          </div>
          {shownCats.length === 0 && <p className="px-4 pb-4 pt-2 text-center text-sm text-muted">No {catType} categories yet.</p>}
          {shownCats.map((c, i) => (
            <Row key={c.id} last={i === shownCats.length - 1} onClick={() => setEditing({ kind: "category", item: { ...raw("category", c), amount: c.amount } })}>
              <span className={`size-3 shrink-0 rounded-full ${c.color}`} />
              <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-ink">{c.name}</span>
              {c.mode === "percent" && <span className="rounded-full bg-sky px-1.5 py-0.5 text-[10px] font-bold text-royal-ink">{fmtPct(c.pct)}</span>}
              <span className="text-sm font-semibold text-muted">{showIn(catView, c.amount)}</span>
              <ChevronRight className="size-4 text-muted" />
            </Row>
          ))}
        </div>
      </Section>

      {/* Pools */}
      <Section title="Budget Pools" Icon={Layers} action={<AddButton onClick={newPool} label="Add budget pool" />}>
        <div className={`${card} overflow-hidden`}>
          <ViewBar view={poolView} onView={setPoolView} base={base} hidden={hidden} />
          {pools.map((p, i) => (
            <Row key={p.id} last={i === pools.length - 1} onClick={() => setEditing({ kind: "pool", item: { ...raw("pool", p), balance: p.balance } })}>
              <span className={`size-3 shrink-0 rounded-full ${p.dot}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium text-ink">{p.label}</span>
                <span className="block truncate text-xs text-muted">
                  {p.id === mainId ? "Baseline · 100%" : p.mode === "percent" ? `${fmtPct(p.pct)} of Main Account` : p.note || "No description"}
                </span>
              </span>
              <span className="text-sm font-semibold text-ink">{showIn(poolView, p.balance, p.id === mainId)}</span>
              <ChevronRight className="size-4 text-muted" />
            </Row>
          ))}
        </div>
      </Section>

      {/* Security */}
      <Section title="Security & Privacy" Icon={ShieldCheck}>
        <div className={`${card} overflow-hidden`}>
          <Row>
            <ScanFace className="size-5 text-muted" strokeWidth={1.8} />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium text-ink">Face ID / Passcode lock</span>
              <span className="block text-xs text-muted">Require unlock when opening the app</span>
            </span>
            <Switch
              checked={security.faceId}
              onChange={(v) => {
                update((s) => ({ security: { ...s.security, faceId: v } }));
                toast(v ? "App lock turned on" : "App lock turned off");
              }}
              label="Face ID or passcode lock"
            />
          </Row>
          <Row last>
            <EyeOff className="size-5 text-muted" strokeWidth={1.8} />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium text-ink">Hide balances on launch</span>
              <span className="block text-xs text-muted">Amounts start masked each time</span>
            </span>
            <Switch checked={security.hideOnLaunch} onChange={(v) => update((s) => ({ security: { ...s.security, hideOnLaunch: v } }))} label="Hide balances on app launch" />
          </Row>
        </div>
      </Section>

      {/* Data */}
      <Section title="Data Backup & Reset" Icon={Download}>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              exportJSON(state);
              update({ lastBackup: new Date().toISOString() });
              toast("Backup downloaded");
            }}
            className={`${card} flex flex-col items-start gap-3 p-4 text-left transition active:scale-[0.98]`}
          >
            <span className="glow-soft grid size-10 place-items-center rounded-full bg-royal text-white">
              <Download className="size-5" strokeWidth={2} />
            </span>
            <span>
              <span className="block text-[15px] font-semibold text-ink">Export Data</span>
              <span className="block text-xs text-muted">Download as JSON</span>
            </span>
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className={`${card} flex flex-col items-start gap-3 p-4 text-left transition active:scale-[0.98]`}>
            <span className="grid size-10 place-items-center rounded-full bg-canvas text-ink">
              <Upload className="size-5" strokeWidth={2} />
            </span>
            <span>
              <span className="block text-[15px] font-semibold text-ink">Import Data</span>
              <span className="block text-xs text-muted">Restore a backup file</span>
            </span>
          </button>
          {preUpdate && (
            <button type="button" onClick={() => setPendingImport(preUpdate)} className={`${card} flex flex-col items-start gap-3 p-4 text-left transition active:scale-[0.98]`}>
              <span className="grid size-10 place-items-center rounded-full bg-canvas text-ink">
                <RotateCcw className="size-5" strokeWidth={2} />
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-ink">Restore old data</span>
                <span className="block text-xs text-muted">Copy saved before an update</span>
              </span>
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            aria-label="Import backup file"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                setPendingImport(await importJSON(f));
              } catch {
                toast("That file isn't a Money backup");
              }
            }}
          />
          <button type="button" onClick={() => setConfirmReset(true)} className={`${card} flex flex-col items-start gap-3 p-4 text-left transition active:scale-[0.98]`}>
            <span className="grid size-10 place-items-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-400/15 dark:text-rose-400">
              <RotateCcw className="size-5" strokeWidth={2} />
            </span>
            <span>
              <span className="block text-[15px] font-semibold text-ink">Reset All</span>
              <span className="block text-xs text-muted">Back to default values</span>
            </span>
          </button>
        </div>
        <p className="mt-6 text-center text-xs text-muted">Money · v1.0 · Saved on this device</p>
      </Section>

      <ProfileSheet
        open={profileOpen}
        profile={profile}
        onClose={() => setProfileOpen(false)}
        onSave={(p) => {
          update({ profile: p });
          setProfileOpen(false);
          toast("Profile updated");
        }}
      />
      <ItemSheet
        kind={editing?.kind ?? "category"}
        item={editing?.item ?? null}
        base={base}
        isMainPool={editing?.kind === "pool" && editing.item.id === mainId}
        canDelete={editing?.kind !== "pool" || (pools.length > 1 && editing.item.id !== mainId)}
        onClose={() => setEditing(null)}
        onSave={(item) => saveItem(editing.kind, item)}
        onDelete={(item) => deleteItem(editing.kind, item)}
      />
      <Sheet open={!!pendingImport} onClose={() => setPendingImport(null)} title="Replace your data?" subtitle="Everything now in the app is swapped for this copy">
        <button
          type="button"
          onClick={() => {
            replace(pendingImport);
            setPendingImport(null);
            toast("Data restored");
          }}
          className="mt-5 h-14 w-full rounded-full bg-rose-500 text-[15px] font-semibold text-white transition active:scale-[0.98]"
        >
          Replace my data
        </button>
        <button type="button" onClick={() => setPendingImport(null)} className="mt-2 h-12 w-full rounded-full text-sm font-semibold text-ink">
          Cancel
        </button>
      </Sheet>
      <ConfirmSheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          reset();
          setConfirmReset(false);
          toast("All values reset to default");
        }}
      />
    </>
  );
}
