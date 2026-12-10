import { useRef } from "react";

export default function FilterPills({ filters, active, onChange }) {
  const refs = useRef({});
  const select = (id) => {
    onChange(id);
    refs.current[id]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  return (
    <nav aria-label="Categories" className="-mx-5">
      <div role="tablist" className="no-scrollbar -my-3 flex snap-x scroll-px-5 gap-2 overflow-x-auto scroll-smooth px-5 py-3">
        {filters.map((f) => {
          const on = f.id === active;
          return (
            <button
              key={f.id}
              ref={(el) => (refs.current[f.id] = el)}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => select(f.id)}
              className={`shrink-0 snap-start whitespace-nowrap rounded-full border px-5 py-2.5 text-sm transition-all duration-300 active:scale-95 ${
                on
                  ? "glow border-solid bg-solid font-semibold text-on-solid shadow-[0_6px_16px_-6px_rgba(14,15,18,0.5)]"
                  : "border-line bg-surface font-medium text-ink/70 hover:border-ink/20 hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
