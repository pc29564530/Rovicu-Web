import Link from "next/link";

// Tabs is a row of link tabs driven by a query param, so each tab has a URL.
export default function Tabs({ tabs, current, hrefFor, label }) {
  return (
    <nav aria-label={label} className="no-scrollbar flex overflow-x-auto border-b border-sc-line px-1.5">
      {tabs.map(([key, name]) => {
        const on = key === current;
        return (
          <Link
            key={key}
            href={hrefFor(key)}
            scroll={false}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center border-b-2 px-3.5 text-sm font-semibold ${
              on ? "border-sc-accent text-white" : "border-transparent text-sc-muted hover:text-white"
            }`}
          >
            {name}
          </Link>
        );
      })}
    </nav>
  );
}

export function Panel({ title, children, className = "", action }) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-sc-line bg-sc-surface ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
          <h2 className="text-[13px] font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
