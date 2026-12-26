"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Crest from "./Crest";

const EMPTY = { tournaments: [], teams: [], matches: [] };

function SearchIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

// SearchBox is the header search with live suggestions for competitions,
// teams and matches. Enter opens the full results page.
// Every sport has competition and match pages; only football has team pages,
// so another sport's team opens its search results.
function hrefs(sport) {
  const fb = sport === "football";
  return {
    tournament: (t) => `/${sport}/league/${t.public_id}`,
    team: (t) => (fb ? `/football/team/${t.public_id}` : `/search?sport=${sport}&q=${encodeURIComponent(t.name)}`),
    match: (m) => `/${sport}/match/${m.public_id}`,
  };
}

export default function SearchBox({ initial = "", sport = "football" }) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState(initial);
  const [results, setResults] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?sport=${sport}&q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : EMPTY))
        .then((data) => {
          setResults(data);
          setActive(-1);
        })
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, sport]);

  useEffect(() => {
    const close = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const shown = q.trim().length >= 2 ? results : EMPTY;
  const to = hrefs(sport);
  const all = `/search?${sport === "football" ? "" : `sport=${sport}&`}q=${encodeURIComponent(q.trim())}`;
  const items = [
    ...shown.tournaments.map((t) => ({
      key: t.public_id,
      href: to.tournament(t),
      label: t.name,
      sub: t.country || "Competition",
      logo: t.logo_url,
      group: "Competitions",
    })),
    ...shown.teams.map((t) => ({
      key: t.public_id,
      href: to.team(t),
      label: t.name,
      sub: t.country || "Team",
      logo: t.logo_url,
      group: "Teams",
    })),
    ...shown.matches.map((m) => ({
      key: m.public_id,
      href: to.match(m),
      label: `${m.home_team?.name ?? "TBD"} vs ${m.away_team?.name ?? "TBD"}`,
      sub: m.tournament?.name ?? "Match",
      logo: m.tournament?.logo_url,
      group: "Matches",
    })),
  ];

  const go = (href) => {
    setOpen(false);
    router.push(href);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && items[active]) go(items[active].href);
      else if (q.trim().length >= 2) go(all);
    }
  };

  const showList = open && q.trim().length >= 2;

  return (
    <div ref={boxRef} className="relative w-full">
      <label htmlFor="site-search" className="sr-only">
        Search competitions, teams and matches
      </label>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sc-muted">
        <SearchIcon />
      </span>
      <input
        id="site-search"
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search teams, competitions"
        className="h-10 w-full rounded-lg border border-sc-line bg-sc-bg pl-9 pr-3 text-sm text-white placeholder:text-sc-muted focus:border-sc-accent focus:outline-none"
      />
      {showList && (
        <div
          id={listId}
          role="listbox"
          aria-label="Suggestions"
          className="absolute left-0 right-0 top-12 z-50 max-h-[70vh] overflow-y-auto rounded-xl border border-sc-line bg-sc-surface p-1.5 shadow-2xl shadow-black/50"
        >
          {items.length === 0 && <p className="px-3 py-3 text-sm text-sc-muted">No results for “{q.trim()}”</p>}
          {items.map((it, i) => (
            <div key={`${it.group}-${it.key}`}>
              {(i === 0 || items[i - 1].group !== it.group) && (
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-sc-muted">{it.group}</p>
              )}
              <a
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                href={it.href}
                onClick={(e) => {
                  e.preventDefault();
                  go(it.href);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm ${i === active ? "bg-sc-raised" : ""}`}
              >
                <Crest src={it.logo} name={it.label} size={22} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-white">{it.label}</span>
                  <span className="block truncate text-xs text-sc-muted">{it.sub}</span>
                </span>
              </a>
            </div>
          ))}
          {items.length > 0 && (
            <a
              href={all}
              onClick={(e) => {
                e.preventDefault();
                go(all);
              }}
              className="mt-1 flex min-h-11 items-center justify-center rounded-lg border-t border-sc-line text-sm font-semibold text-sc-accent hover:bg-sc-raised"
            >
              See all results
            </a>
          )}
        </div>
      )}
    </div>
  );
}
