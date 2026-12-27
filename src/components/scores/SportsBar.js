"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import SportIcon from "./SportIcon";

// SportsBar is the second header: one tab per sport, with how many of its
// matches are live. The tab of the page's sport is marked; football's
// scores are /explore. The Home page has no sports bar.
export default function SportsBar({ sports, live }) {
  const path = usePathname();
  if (path === "/") return null;
  const current =
    path === "/explore" ? "football" : sports.find(([k]) => path === `/${k}` || path.startsWith(`/${k}/`))?.[0];
  return (
    <nav aria-label="Sports" className="sticky top-0 z-40 border-b border-sc-line bg-sc-surface">
      <div className="no-scrollbar mx-auto flex max-w-[1280px] overflow-x-auto px-1 sm:px-2">
        {sports.map(([key, name]) => {
          const on = key === current;
          const n = live[key] ?? 0;
          return (
            <Link
              key={key}
              href={key === "football" ? "/explore" : `/${key}`}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-[46px] shrink-0 items-center gap-2 border-b-[3px] px-4 text-sm font-semibold ${
                on ? "border-sc-accent text-white" : "border-transparent text-sc-muted hover:text-white"
              }`}
            >
              <SportIcon sport={key} />
              {name}
              {n > 0 && <span className="whitespace-nowrap text-xs font-bold text-sc-live">{n} live</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
