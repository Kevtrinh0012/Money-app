export default function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-300 active:scale-95 ${checked ? "glow-soft bg-royal" : "bg-line"}`}
    >
      <span
        className={`absolute left-[3px] top-[3px] size-6 rounded-full bg-white shadow-[0_2px_6px_rgba(14,15,18,0.2)] transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}
