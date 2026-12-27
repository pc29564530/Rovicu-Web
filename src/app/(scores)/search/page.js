import Link from "next/link";
import { SPORTS, isSport, search } from "@/lib/football";
import Crest from "@/components/scores/Crest";
import MatchRow from "@/components/scores/MatchRow";
import SearchBox from "@/components/scores/SearchBox";
import { Panel } from "@/components/scores/Tabs";

export async function generateMetadata({ searchParams }) {
  const { q } = await searchParams;
  return { title: q ? `“${q}” — Search Rovicu` : "Search — Rovicu", robots: { index: false } };
}

export default async function SearchPage({ searchParams }) {
  const sp = await searchParams;
  const sport = isSport(sp.sport) ? sp.sport : "football";
  const term = (sp.q ?? "").trim();
  const { tournaments, teams, matches } = await search(term, { limit: 30, sport });
  const total = tournaments.length + teams.length + matches.length;
  const fb = sport === "football";

  return (
    <div className="mx-auto flex max-w-[880px] flex-col gap-4 px-4 py-6 sm:px-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{term ? `Results for “${term}”` : "Search"}</h1>
      <SearchBox key={`${sport}:${term}`} initial={term} sport={sport} />
      <nav aria-label="Search in sport" className="flex gap-1.5">
        {SPORTS.map(([k, name]) => (
          <Link
            key={k}
            href={`/search?${k === "football" ? "" : `sport=${k}&`}q=${encodeURIComponent(term)}`}
            aria-current={k === sport ? "true" : undefined}
            className={`flex min-h-[30px] items-center rounded-full px-3 text-[13px] font-semibold ${
              k === sport ? "bg-sc-accent text-sc-bg" : "bg-sc-raised text-white hover:bg-sc-line"
            }`}
          >
            {name}
          </Link>
        ))}
      </nav>
      {term.length < 2 ? (
        <p className="text-sc-muted">Type at least 2 letters to search competitions, teams and matches.</p>
      ) : total === 0 ? (
        <p className="text-sc-muted">Nothing found in {sport}. Try a shorter name, or another sport.</p>
      ) : (
        <>
          {tournaments.length > 0 && (
            <Panel title={`Competitions (${tournaments.length})`}>
              <EntityList
                items={tournaments}
                href={(t) => `/${sport}/league/${t.public_id}`}
              />
            </Panel>
          )}
          {teams.length > 0 && (
            <Panel title={`Teams (${teams.length})`}>
              <EntityList items={teams} href={fb ? (t) => `/football/team/${t.public_id}` : null} />
            </Panel>
          )}
          {matches.length > 0 && (
            <Panel title={`Matches (${matches.length})`}>
              {matches.map((m) => (
                <MatchRow key={m.public_id} m={m} sport={sport} showDate />
              ))}
            </Panel>
          )}
        </>
      )}
    </div>
  );
}

function EntityList({ items, href }) {
  return (
    <ul className="grid sm:grid-cols-2">
      {items.map((it) => {
        const body = (
          <>
            <Crest src={it.logo_url} name={it.name} size={28} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{it.name}</span>
              <span className="block truncate text-xs text-sc-muted">{it.country || "International"}</span>
            </span>
          </>
        );
        const cls = "flex min-h-14 items-center gap-3 border-t border-sc-line px-4";
        return (
          <li key={it.public_id}>
            {href ? (
              <Link href={href(it)} className={`${cls} hover:bg-sc-raised`}>
                {body}
              </Link>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
