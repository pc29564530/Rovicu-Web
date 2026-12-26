import Link from "next/link";
import { notFound } from "next/navigation";
import {
  SPORTS,
  genderOfTournament,
  getSeasons,
  getStandings,
  getTournament,
  getTournamentMatches,
  isFinished,
  isLive,
} from "@/lib/football";
import Crest from "./Crest";
import MatchRow from "./MatchRow";
import Standings from "./Standings";
import AutoRefresh from "./AutoRefresh";
import Tabs from "./Tabs";
import CricketTable, { TeamList } from "./CricketTable";
import { FORMAT, formatCounts, formatKey, pointsTable, seriesSummary, teamStats } from "@/lib/cricketTable";
import { Pill } from "./Explore";

const TYPE_LABEL = { league: "League", cup: "Cup", friendly: "Friendlies", international: "International" };
const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export async function competitionMetadata(sport, params) {
  const { id } = await params;
  const t = await getTournament(id, sport);
  return t
    ? { title: `${t.name} fixtures, results and table — Rovicu`, description: `${t.name} live scores, fixtures, results and standings.` }
    : { title: "Competition — Rovicu" };
}

// byRound groups matches under their round name, keeping list order.
function byRound(matches) {
  const out = [];
  for (const m of matches) {
    const key = m.round ?? "Matches";
    if (out.at(-1)?.round !== key) out.push({ round: key, matches: [] });
    out.at(-1).matches.push(m);
  }
  return out;
}

// Competition is a competition's page in any sport: overview, table (when
// the sport has one), fixtures and results.
export default async function Competition({ sport, params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const t = await getTournament(id, sport);
  if (!t) notFound();

  const [matches, table, seasons] = await Promise.all([
    getTournamentMatches(id, sport),
    getStandings(id, sport),
    getSeasons(id, sport),
  ]);
  const cricket = sport === "cricket";
  // Cricket has no provider table: its table and team records are worked out
  // from the results, and fixtures and results share one Matches tab.
  const cricketTable = cricket ? pointsTable(matches) : [];
  const teams = cricket ? [...teamStats(matches)].sort((a, b) => a.team.name.localeCompare(b.team.name)) : [];
  const series = cricket ? seriesSummary(matches) : [];
  const showCricketTable = cricketTable.length >= 3 && cricketTable.some((r) => r.played > 0);

  const tabs = cricket
    ? [
        ["overview", "Overview"],
        ["matches", "Matches"],
        ...(showCricketTable ? [["table", "Table"]] : []),
        ...(teams.length ? [["participants", "Participants"]] : []),
      ]
    : [
        ["overview", "Overview"],
        ...(table.length ? [["table", "Table"]] : []),
        ["fixtures", "Fixtures"],
        ["results", "Results"],
      ];
  // Old cricket links to Fixtures or Results open Matches.
  const asked = cricket && (sp.tab === "fixtures" || sp.tab === "results") ? "matches" : sp.tab;
  const tab = tabs.some(([k]) => k === asked) ? asked : "overview";

  const season = seasons.find((s) => s.is_current) ?? seasons[0];
  const sorted = [...matches].sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));
  const live = sorted.filter(isLive);
  const results = sorted.filter(isFinished).reverse();
  const fixtures = sorted.filter((m) => m.status === "scheduled");
  const base = `/${sport}/league/${id}`;

  const where = [season?.metadata?.venue, season?.metadata?.city].filter(Boolean).join(", ");
  const dates =
    season?.start_date && season?.end_date
      ? `${DATE.format(new Date(season.start_date))} – ${DATE.format(new Date(season.end_date))}`
      : null;
  const facts = [
    SPORTS.find(([k]) => k === sport)?.[1],
    t.country,
    season?.name ? `Season ${season.name.includes(t.name) ? season.year : season.name}` : null,
    TYPE_LABEL[t.type],
    genderOfTournament(t) === "women" ? "Women" : null,
  ].filter(Boolean);

  return (
    <div>
      {live.length > 0 && <AutoRefresh seconds={30} />}
      <header className="border-b border-sc-line bg-gradient-to-b from-sc-raised to-sc-bg">
        <div className="mx-auto flex max-w-[1080px] items-center gap-4 px-4 py-6 sm:px-5">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-white p-2.5">
            <Crest src={t.logo_url} name={t.name} size={60} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{t.name}</h1>
            <p className="mt-1 text-sm text-sc-muted">{facts.join(" · ")}</p>
            {(dates || where) && <p className="mt-0.5 text-sm text-sc-muted">{[dates, where].filter(Boolean).join(" · ")}</p>}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1080px] px-4 py-4 sm:px-5">
        <div className="overflow-hidden rounded-xl border border-sc-line bg-sc-surface">
          <Tabs
            label="Competition sections"
            tabs={tabs}
            current={tab}
            hrefFor={(k) => (k === "overview" ? base : `${base}?tab=${k}`)}
          />

          {cricket && tab === "overview" && <CricketOverview matches={matches} teams={teams} series={series} live={live.length} base={base} />}
          {cricket && tab === "matches" && <CricketMatches
              matches={sorted}
              sport={sport}
              base={base}
              // Old Fixtures and Results links open the matching filter.
              sp={sp.tab === "fixtures" ? { ...sp, show: "upcoming" } : sp.tab === "results" ? { ...sp, show: "results" } : sp}
            />}
          {cricket && tab === "table" && (
            <div className="py-2">
              <CricketTable rows={cricketTable} />
              <p className="border-t border-sc-line px-4 py-3 text-xs text-sc-muted">
                2 points for a win, 1 for a no result, tie or draw. Worked out from the results on Rovicu.
              </p>
            </div>
          )}
          {cricket && tab === "participants" && <TeamList teams={teams} />}

          {!cricket && tab === "overview" && (
            <div className={`grid grid-cols-[minmax(0,1fr)] ${table.length ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
              <div className={table.length ? "md:border-r md:border-sc-line" : ""}>
                {live.length > 0 && <Block title="Live now" matches={live} sport={sport} />}
                <Block title="Next matches" matches={fixtures.slice(0, 8)} empty="No upcoming matches scheduled." sport={sport} showDate />
                <Block title="Latest results" matches={results.slice(0, 8)} empty="No results yet." sport={sport} showDate />
              </div>
              {table.length > 0 && (
                <div>
                  <h2 className="px-4 pb-2 pt-3 text-[13px] font-bold">Table</h2>
                  <Standings rows={table} compact />
                </div>
              )}
            </div>
          )}
          {!cricket && tab === "table" && (
            <div className="py-2">
              <Standings rows={table} />
            </div>
          )}
          {tab === "fixtures" &&
            (fixtures.length || live.length ? (
              byRound([...live, ...fixtures]).map((g, i) => (
                <Block key={`${g.round}-${i}`} title={g.round} matches={g.matches} sport={sport} showDate />
              ))
            ) : (
              <p className="px-4 py-12 text-center text-sc-muted">No upcoming matches scheduled.</p>
            ))}
          {tab === "results" &&
            (results.length ? (
              byRound(results).map((g, i) => (
                <Block key={`${g.round}-${i}`} title={g.round} matches={g.matches} sport={sport} showDate />
              ))
            ) : (
              <p className="px-4 py-12 text-center text-sc-muted">No results yet.</p>
            ))}
        </div>
      </div>
    </div>
  );
}

function Block({ title, matches, empty, showDate, sport }) {
  return (
    <section>
      <h2 className="flex min-h-[38px] items-center bg-sc-raised px-3 text-[13px] font-bold">{title}</h2>
      {matches.length ? (
        matches.map((m) => <MatchRow key={m.public_id} m={m} sport={sport} showDate={showDate} />)
      ) : (
        <p className="border-t border-sc-line px-4 py-5 text-sc-muted">{empty}</p>
      )}
    </section>
  );
}

// CricketOverview is a cricket competition's details, with no match lists:
// the series result, how many matches of each format and how many are
// played, then dates, teams and venues.
function CricketOverview({ matches, teams, series, live, base }) {
  const formats = formatCounts(matches);
  const times = matches.map((m) => m.start_time).filter(Boolean).sort();
  const dates = times.length ? `${DATE.format(new Date(times[0]))} – ${DATE.format(new Date(times.at(-1)))}` : null;
  const venues = [...new Set(matches.map((m) => [m.venue_name, m.venue_city].filter(Boolean).join(", ")).filter(Boolean))];
  const details = [
    ["Matches", `${matches.length}`],
    ["Dates", dates],
    ["Teams", teams.length > 4 ? `${teams.length} teams` : teams.map((t) => t.team.name).join(", ")],
    ["Venues", venues.length > 3 ? `${venues.length} venues` : venues.join(" · ")],
  ].filter(([, v]) => v);

  return (
    <div>
      {series.length > 0 && (
        <div className="border-b border-sc-line px-4 py-4 text-center">
          {series.map((line) => (
            <p key={line} className="text-base font-bold">{line}</p>
          ))}
        </div>
      )}
      {live > 0 && (
        <Link href={`${base}?tab=matches`} className="flex min-h-11 items-center justify-center gap-2 border-b border-sc-line text-sm font-semibold text-sc-live hover:underline">
          <span className="live-dot h-2 w-2 rounded-full bg-sc-live" aria-hidden="true" />
          {live} {live === 1 ? "match" : "matches"} live now
        </Link>
      )}

      <h2 className="flex min-h-[38px] items-center bg-sc-raised px-4 text-[13px] font-bold">Formats</h2>
      {formats.length ? (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 p-4 sm:grid-cols-3">
          {formats.map((f) => (
            <li key={f.key} className="rounded-xl border border-sc-line bg-sc-raised/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-sc-muted">{f.format}</p>
              <p className="mt-1 text-3xl font-extrabold tabular-nums">{f.total}</p>
              <p className="text-xs text-sc-muted">{f.total === 1 ? "match" : "matches"}</p>
              <p className="mt-3 text-[13px] text-sc-muted">
                {[`${f.played} played`, f.live ? `${f.live} live` : null, `${f.upcoming} to play`].filter(Boolean).join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-5 text-sc-muted">No matches in this competition yet.</p>
      )}

      <h2 className="flex min-h-[38px] items-center bg-sc-raised px-4 text-[13px] font-bold">Details</h2>
      <dl>
        {details.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 border-t border-sc-line px-4 py-3 text-sm first:border-t-0">
            <dt className="text-sc-muted">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const SHOW = [
  ["all", "All"],
  ["live", "Live"],
  ["upcoming", "Upcoming"],
  ["results", "Results"],
];

// CricketMatches is the Matches tab: live, upcoming and results, with
// filters for status, format (when the competition has more than one) and
// team. The filters live in the address, so a filtered list can be shared.
function CricketMatches({ matches, sport, base, sp }) {
  const formats = formatCounts(matches).map((f) => f.key);
  const teams = [...teamStats(matches)].map((s) => s.team).sort((a, b) => a.name.localeCompare(b.name));
  const show = SHOW.some(([k]) => k === sp.show) ? sp.show : "all";
  const format = formats.length > 1 && formats.includes(sp.format) ? sp.format : "all";
  const team = teams.some((t) => t.public_id === sp.team) ? sp.team : "";

  const href = (change) => {
    const p = new URLSearchParams({ tab: "matches" });
    const next = { show, format, team, ...change };
    if (next.show !== "all") p.set("show", next.show);
    if (next.format !== "all") p.set("format", next.format);
    if (next.team) p.set("team", next.team);
    return `${base}?${p}`;
  };

  const picked = matches.filter(
    (m) =>
      (format === "all" || formatKey(m) === format) &&
      (!team || m.home_team?.public_id === team || m.away_team?.public_id === team),
  );
  const live = picked.filter(isLive);
  const upcoming = picked.filter((m) => m.status === "scheduled");
  const results = picked.filter(isFinished).reverse();
  const liveCount = matches.filter(isLive).length;
  const nothing = { all: picked, live, upcoming, results }[show].length === 0;
  const selected = teams.find((t) => t.public_id === team);

  if (!matches.length) return <p className="px-4 py-12 text-center text-sc-muted">No matches in this competition yet.</p>;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-t border-sc-line px-3 py-2.5">
        <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5">
          {SHOW.map(([k, name]) => (
            <Pill key={k} href={href({ show: k })} on={show === k}>
              {name}
              {k === "live" && liveCount > 0 && <span className={show === k ? "" : "text-sc-live"}>{liveCount}</span>}
            </Pill>
          ))}
        </div>
        {formats.length > 1 && (
          <div role="group" aria-label="Format" className="flex flex-wrap gap-1.5 sm:ml-auto">
            <Pill href={href({ format: "all" })} on={format === "all"}>All formats</Pill>
            {formats.map((f) => (
              <Pill key={f} href={href({ format: f })} on={format === f}>{FORMAT[f]}</Pill>
            ))}
          </div>
        )}
      </div>
      {teams.length > 2 && (
        <nav aria-label="Team" className="flex gap-1.5 overflow-x-auto px-3 pb-2.5">
          <Pill href={href({ team: "" })} on={!team}>All teams</Pill>
          {teams.map((t) => (
            <Pill key={t.public_id} href={href({ team: t.public_id })} on={team === t.public_id}>
              <Crest src={t.logo_url} name={t.name} size={16} />
              <span className="whitespace-nowrap">{t.short_name || t.name}</span>
            </Pill>
          ))}
        </nav>
      )}

      {nothing ? (
        <div className="flex flex-col items-center gap-3 border-t border-sc-line px-6 py-12 text-center">
          <p className="text-sc-muted">
            {show === "live" ? "No matches are being played right now" : show === "upcoming" ? "No matches left to play" : show === "results" ? "No results yet" : "No matches"}
            {selected ? ` for ${selected.name}` : ""}
            {format !== "all" ? ` in ${FORMAT[format]}` : ""}.
          </p>
          {(show !== "all" || format !== "all" || team) && (
            <Link href={href({ show: "all", format: "all", team: "" })} scroll={false} className="text-sm font-semibold text-sc-accent hover:underline">
              Show all matches
            </Link>
          )}
        </div>
      ) : (
        <>
          {(show === "all" || show === "live") && live.length > 0 && <Block title="Live now" matches={live} sport={sport} />}
          {(show === "all" || show === "upcoming") && upcoming.length > 0 && (
            <>
              {show === "all" && <h2 className="flex min-h-[44px] items-center border-t border-sc-line px-4 text-sm font-bold">Upcoming</h2>}
              {byRound(upcoming).map((g, i) => (
                <Block key={`f-${g.round}-${i}`} title={g.round} matches={g.matches} sport={sport} showDate />
              ))}
            </>
          )}
          {(show === "all" || show === "results") && results.length > 0 && (
            <>
              {show === "all" && <h2 className="flex min-h-[44px] items-center border-t border-sc-line px-4 text-sm font-bold">Results</h2>}
              {byRound(results).map((g, i) => (
                <Block key={`r-${g.round}-${i}`} title={g.round} matches={g.matches} sport={sport} showDate />
              ))}
            </>
          )}
        </>
      )}
    </>
  );
}
