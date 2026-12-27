"use client";

import { useRouter } from "next/navigation";

const LABEL = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// HomeDate is the match box's date button. The real date input covers the
// label, invisible, so a click or the keyboard opens the browser's calendar.
// template is the page URL with "{date}" where the day goes.
export default function HomeDate({ date, today, template }) {
  const router = useRouter();
  return (
    <span className="relative flex min-h-8 items-center gap-2 rounded-full bg-sc-raised px-3.5 text-[13px] font-semibold focus-within:outline-2 focus-within:outline-sc-accent hover:bg-sc-line">
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </svg>
      <span aria-hidden="true">{date === today ? "Today" : LABEL.format(new Date(`${date}T12:00:00Z`))}</span>
      <input
        type="date"
        aria-label="Match date"
        value={date}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {}
        }}
        onChange={(e) => e.target.value && router.push(template.replace("{date}", e.target.value), { scroll: false })}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </span>
  );
}
