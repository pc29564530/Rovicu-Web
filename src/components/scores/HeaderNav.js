"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SPORTS } from "@/lib/football";

// Explore covers the scores pages, search, and every match, competition, team
// and player page under a sport. The legal pages belong to neither tab.
const EXPLORE = ["/explore", "/search", ...SPORTS.map(([k]) => `/${k}`)];
const within = (path, root) => path === root || path.startsWith(`${root}/`);

const TABS = [
  { href: "/", name: "Home", icon: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z", isOn: (p) => p === "/" },
  {
    href: "/explore",
    name: "Explore",
    icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z",
    isOn: (p) => EXPLORE.some((root) => within(p, root)),
  },
];

// HeaderNav is the header's Home and Explore tabs, with the current one marked.
export default function HeaderNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex self-stretch sm:gap-4">
      {TABS.map((t) => {
        const on = t.isOn(path);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex items-center gap-2 border-y-[3px] border-t-transparent px-2.5 text-sm font-semibold sm:px-3 ${
              on ? "border-b-sc-accent text-white" : "border-b-transparent text-sc-muted hover:text-white"
            }`}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`hidden sm:block ${on ? "text-sc-accent" : ""}`}
            >
              <path d={t.icon} />
            </svg>
            {t.name}
          </Link>
        );
      })}
    </nav>
  );
}
