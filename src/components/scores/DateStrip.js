"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

// The app's date system: the full date as a heading, a strip of the 7 days
// before and after the chosen one (weekday and day number), the chosen day
// filled and today outlined, a Today button when another day is chosen, and a
// calendar to jump to any date.
//
// Days are YYYY-MM-DD strings; hrefFor(day) is built by the server from the
// page's other filters, passed as a template with "{date}" in it.

const WEEKDAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const DAYNUM = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const LONG = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const at = (iso) => new Date(`${iso}T12:00:00Z`);
function shift(iso, n) {
  const d = at(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export default function DateStrip({ date, today, template }) {
  const router = useRouter();
  const strip = useRef(null);
  const picker = useRef(null);
  const href = (d) => template.replace("{date}", d);
  const days = Array.from({ length: 15 }, (_, i) => shift(date, i - 7));
  const heading =
    date === today ? "Today" : date === shift(today, -1) ? "Yesterday" : date === shift(today, 1) ? "Tomorrow" : null;

  // Keep the chosen day in view, as the app scrolls its strip to it.
  useEffect(() => {
    const el = strip.current?.querySelector("[aria-current]");
    if (!el || !strip.current) return;
    const box = strip.current;
    box.scrollLeft = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2;
  }, [date]);

  const openCalendar = () => {
    const el = picker.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
    }
  };

  return (
    <section aria-label="Choose a date" className="border-b border-sc-line px-3 pb-3 pt-2.5">
      <h2 className="mb-2 text-sm font-semibold">
        {heading && <span>{heading}, </span>}
        <span className={heading ? "text-sc-muted" : ""}>{LONG.format(at(date))}</span>
      </h2>
      <div className="flex items-center gap-2">
        <div ref={strip} className="no-scrollbar relative flex min-w-0 flex-1 gap-1.5 overflow-x-auto scroll-smooth">
          {days.map((d) => {
            const on = d === date;
            const isToday = d === today;
            const first = d.endsWith("-01");
            return (
              <Link
                key={d}
                href={href(d)}
                scroll={false}
                aria-current={on ? "date" : undefined}
                aria-label={LONG.format(at(d)) + (isToday ? ", today" : "")}
                className={`flex h-[52px] w-[50px] shrink-0 flex-col items-center justify-center rounded-xl border ${
                  on
                    ? "border-sc-accent bg-sc-accent text-white"
                    : `${isToday ? "border-sc-muted" : "border-sc-line"} bg-sc-raised text-white hover:bg-sc-line`
                }`}
              >
                <span className={`text-[11px] leading-4 ${on ? "text-white" : "text-sc-muted"}`}>
                  {first ? MONTH.format(at(d)) : WEEKDAY.format(at(d))}
                </span>
                <span className="text-sm font-bold">{DAYNUM.format(at(d))}</span>
              </Link>
            );
          })}
        </div>
        {date !== today && (
          <Link
            href={href(today)}
            scroll={false}
            className="flex h-[52px] shrink-0 items-center rounded-xl border border-sc-line bg-sc-raised px-2.5 text-xs font-bold text-sc-accent hover:bg-sc-line"
          >
            Today
          </Link>
        )}
        <span className="relative shrink-0">
          <button
            type="button"
            onClick={openCalendar}
            aria-label="Pick a date from the calendar"
            className="grid h-[52px] w-11 place-items-center rounded-xl border border-sc-line bg-sc-raised text-sc-muted hover:bg-sc-line hover:text-white"
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M16 3v4M8 3v4M3 10h18" />
            </svg>
          </button>
          <input
            ref={picker}
            type="date"
            tabIndex={-1}
            aria-hidden="true"
            value={date}
            onChange={(e) => e.target.value && router.push(href(e.target.value), { scroll: false })}
            className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0"
          />
        </span>
      </div>
    </section>
  );
}
