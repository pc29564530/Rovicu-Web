import Link from "next/link";
import { notFound } from "next/navigation";
import { SPORTS, getMatchLineups, getTeam, getTeamMatches, getTeamSquad, isFinished, isLive } from "@/lib/football";
import { teamRecord, winRate } from "@/lib/teamStats";
import Crest from "./Crest";
import MatchRow, { TournamentHeader } from "./MatchRow";
import AutoRefresh from "./AutoRefresh";
import LocalTime from "./LocalTime";
import Tabs from "./Tabs";
import { Pill } from "./Explore";

export async function teamMetadata(sport, params) {
  const { id } = await params;
  const team = await getTeam(id, sport);
  return team
    ? { title: `${team.name} squad, fixtures, results and stats — Rovicu`, description: `${team.name} live scores, fixtures, results, squad and stats.` }
    : { title: "Team — Rovicu" };
}

const TABS = [
  ["overview", "Overview"],
  ["matches", "Matches"],
  ["squad", "Squad"],
  ["stats", "Stats"],
];
const SHOW = [
  ["all", "All"],
  ["live", "Live"],
  ["upcoming", "Upcoming"],
  ["results", "Results"],
];
const RESULT = { W: "bg-sc-win", D: "bg-sc-draw", L: "bg-sc-loss", N: "bg-sc-raised text-white" };
const RESULT_NAME = { W: "Won", D: "Drawn", L: "Lost", N: "No result" };

// Team is a team's page in any sport: overview, matches, squad and stats.
export default async function Team({ sport, params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const team = await getTeam(id, sport);
  if (!team) notFound();
  const [matches, squad] = await Promise.all([getTeamMatches(id, sport), getTeamSquad(id, sport)]);

  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab : "overview";
  const base = `/${sport}/team/${id}`;
  const live = matches.filter(isLive);
  const upcoming = matches.filter((m) => m.status === "scheduled");
  const results = matches.filter(isFinished).reverse();
  const record = teamRecord(matches, id, sport);
  const players = squad?.players ?? [];

  // The lineup for the team's live match, else its next one: shown only
  // when that match has one for this team (football publishes it about an
  // hour before kick-off; cricket stores the match squad).
  const nextMatch = live[0] ?? upcoming[0] ?? null;
  const lineups = nextMatch ? await getMatchLineups(nextMatch.public_id, sport) : [];
  const own = lineups.find((l) => l.team?.public_id === id);
  const nextLineup = own?.starters?.length ? { ...own, match: nextMatch } : null;

  const facts = [
    SPORTS.find(([k]) => k === sport)?.[1],
    team.nation ?? team.country,
    team.is_national ? "National team" : null,
    team.gender === "F" || team.gender === "female" ? "Women" : null,
    team.founded_year ? `Founded ${team.founded_year}` : null,
  ].filter(Boolean);

  return (
    <div>
      {live.length > 0 && <AutoRefresh seconds={30} />}
      <header className="border-b border-sc-line bg-gradient-to-b from-sc-raised to-sc-bg">
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center gap-4 px-4 py-6 sm:px-5">
          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-white p-2.5">
            <Crest src={team.logo_url} name={team.name} size={60} />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{team.name}</h1>
            <p className="mt-1 text-sm text-sc-muted">{facts.join(" · ")}</p>
            {team.venue_name && <p className="mt-0.5 text-sm text-sc-muted">Ground: {team.venue_name}</p>}
          </div>
          {record.form.length > 0 && <Form form={record.form} sport={sport} />}
        </div>
      </header>

      <div className="mx-auto max-w-[1080px] px-4 py-4 sm:px-5">
        <div className="overflow-hidden rounded-xl border border-sc-line bg-sc-surface">
          <Tabs label="Team sections" tabs={TABS} current={tab} hrefFor={(k) => (k === "overview" ? base : `${base}?tab=${k}`)} />

          {tab === "overview" && (
            <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="md:border-r md:border-sc-line">
                {live.length > 0 && <Block title="Live now" matches={live} sport={sport} />}
                <Block title="Next matches" matches={upcoming.slice(0, 3)} empty="No upcoming matches scheduled." sport={sport} />
                <Block title="Latest results" matches={results.slice(0, 5)} empty="No results yet." sport={sport} />
              </div>
              <div>
                {nextLineup && <NextLineup l={nextLineup} teamId={id} sport={sport} base={base} />}
                <h2 className="flex min-h-[38px] items-center bg-sc-raised px-4 text-[13px] font-bold">Record</h2>
                <Summary rec={record.overall} sport={sport} />
                <h2 className="flex min-h-[38px] items-center justify-between bg-sc-raised px-4 text-[13px] font-bold">
                  Squad
                  {players.length > 0 && (
                    <Link href={`${base}?tab=squad`} className="text-xs font-semibold text-sc-accent hover:underline">
                      All {players.length} players
                    </Link>
                  )}
                </h2>
                {players.length ? (
                  <ul>
                    {players.slice(0, 6).map((p) => (
                      <PlayerRow key={p.public_id} p={p} sport={sport} />
                    ))}
                  </ul>
                ) : (
                  <p className="px-4 py-5 text-sc-muted">No squad listed yet.</p>
                )}
              </div>
            </div>
          )}

          {tab === "matches" && <Matches matches={matches} sport={sport} base={base} show={sp.show} />}
          {tab === "squad" && (
            <>
              {nextLineup && <NextLineup l={nextLineup} teamId={id} sport={sport} base={base} full />}
              {(players.length > 0 || !nextLineup) && (
                <>
                  {nextLineup && <h2 className="flex min-h-[44px] items-center border-t border-sc-line px-4 text-sm font-bold">Full squad</h2>}
                  <Squad squad={squad} sport={sport} />
                </>
              )}
            </>
          )}
          {tab === "stats" && <Stats record={record} sport={sport} />}
        </div>
      </div>
    </div>
  );
}

function Form({ form, sport }) {
  return (
    <div>
      <p className="mb-1 text-xs text-sc-muted">Recent form</p>
      <ol className="flex gap-1">
        {form.map(({ match, result }) => (
          <li key={match.public_id}>
            <Link
              href={`/${sport}/match/${match.public_id}`}
              title={`${RESULT_NAME[result]}: ${match.home_team?.name} ${match.home_score_text ?? ""} – ${match.away_score_text ?? ""} ${match.away_team?.name}`}
              className={`grid h-6 w-6 place-items-center rounded text-xs font-bold text-sc-bg ${RESULT[result]}`}
            >
              {result === "N" ? "–" : result}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Block({ title, matches, empty, sport }) {
  return (
    <section>
      <h2 className="flex min-h-[38px] items-center bg-sc-raised px-4 text-[13px] font-bold">{title}</h2>
      {matches.length ? (
        matches.map((m) => <MatchRow key={m.public_id} m={m} sport={sport} showDate />)
      ) : (
        <p className="border-t border-sc-line px-4 py-5 text-sc-muted">{empty}</p>
      )}
    </section>
  );
}

// byTournament groups matches under their competition, keeping list order.
function byTournament(matches) {
  const out = [];
  for (const m of matches) {
    const key = m.tournament?.public_id ?? "other";
    if (out.at(-1)?.key !== key) out.push({ key, tournament: m.tournament, matches: [] });
    out.at(-1).matches.push(m);
  }
  return out;
}

// Matches is the Matches tab: All, Live, Upcoming or Results, grouped by
// competition. The filter lives in the address so it can be shared.
function Matches({ matches, sport, base, show: asked }) {
  const show = SHOW.some(([k]) => k === asked) ? asked : "all";
  const live = matches.filter(isLive);
  const upcoming = matches.filter((m) => m.status === "scheduled");
  const results = matches.filter(isFinished).reverse();
  const href = (k) => (k === "all" ? `${base}?tab=matches` : `${base}?tab=matches&show=${k}`);
  const sections =
    show === "live"
      ? [["Live now", live]]
      : show === "upcoming"
        ? [["Upcoming", upcoming]]
        : show === "results"
          ? [["Results", results]]
          : [["Live now", live], ["Upcoming", upcoming], ["Results", results]];
  const nothing = sections.every(([, list]) => list.length === 0);

  return (
    <>
      <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5 px-3 py-2.5">
        {SHOW.map(([k, name]) => (
          <Pill key={k} href={href(k)} on={show === k}>
            {name}
            {k === "live" && live.length > 0 && <span className={show === k ? "" : "text-sc-live"}>{live.length}</span>}
          </Pill>
        ))}
      </div>
      {nothing ? (
        <p className="border-t border-sc-line px-4 py-12 text-center text-sc-muted">
          {show === "live" ? "Not playing right now." : show === "upcoming" ? "No upcoming matches scheduled." : show === "results" ? "No results yet." : "No matches yet."}
        </p>
      ) : (
        sections
          .filter(([, list]) => list.length > 0)
          .map(([title, list]) => (
            <section key={title}>
              {show === "all" && <h2 className="flex min-h-[44px] items-center border-t border-sc-line px-4 text-sm font-bold">{title}</h2>}
              {byTournament(list).map((g, i) => (
                <div key={`${g.key}-${i}`}>
                  <TournamentHeader tournament={g.tournament} sport={sport} />
                  {g.matches.map((m) => (
                    <MatchRow key={m.public_id} m={m} sport={sport} showDate />
                  ))}
                </div>
              ))}
            </section>
          ))
      )}
    </>
  );
}

// NextLineup is the team's lineup for its live or next match: the match it
// is for, then the starters (football's XI, cricket's match squad) and, in
// full, the substitutes. Overview shows the starters and links to the rest.
// Football lineups give the position as a letter.
const POSITION = { G: "Goalkeeper", D: "Defender", M: "Midfielder", F: "Forward" };

function NextLineup({ l, teamId, sport, base, full = false }) {
  const m = l.match;
  const home = m.home_team?.public_id === teamId;
  const opponent = home ? m.away_team : m.home_team;
  const live = isLive(m);
  const football = sport === "football";
  const row = (p) => ({
    public_id: p.player_public_id,
    name: p.is_captain ? `${p.name} (C)` : p.name,
    photo_url: p.photo_url,
    position: POSITION[p.position] ?? p.position,
    shirt_number: p.shirt_number,
  });
  const subs = l.substitutes ?? [];
  const sub = "flex min-h-[34px] items-center border-t border-sc-line px-4 text-xs font-semibold uppercase tracking-wide text-sc-muted";

  return (
    <section>
      <h2 className="flex min-h-[38px] items-center justify-between bg-sc-raised px-4 text-[13px] font-bold">
        {football ? (live ? "Lineup" : "Next match lineup") : live ? "Match squad" : "Next match squad"}
        {l.formation && <span className="font-semibold text-sc-muted">{l.formation}</span>}
      </h2>
      <Link href={`/${sport}/match/${m.public_id}`} className="flex min-h-10 flex-wrap items-center gap-x-1.5 border-t border-sc-line px-4 py-2 text-[13px] hover:bg-sc-raised">
        {live ? (
          <span className="flex items-center gap-1.5 font-semibold text-sc-live">
            <span aria-hidden="true" className="live-dot h-1.5 w-1.5 rounded-full bg-sc-live" />
            Live now
          </span>
        ) : (
          <LocalTime iso={m.start_time} format="datetime" className="font-semibold" />
        )}
        <span className="text-sc-muted">·</span>
        <span>
          {home ? "vs" : "at"} {opponent?.name ?? "TBD"}
        </span>
        {m.tournament?.name && <span className="truncate text-sc-muted">· {m.tournament.name}</span>}
      </Link>
      {football && <h3 className={sub}>Starting XI</h3>}
      <ul>
        {l.starters.map((p) => (
          <PlayerRow key={p.player_public_id} p={row(p)} sport={sport} />
        ))}
      </ul>
      {subs.length > 0 &&
        (full ? (
          <>
            <h3 className={sub}>Substitutes</h3>
            <ul>
              {subs.map((p) => (
                <PlayerRow key={p.player_public_id} p={row(p)} sport={sport} />
              ))}
            </ul>
          </>
        ) : (
          <Link href={`${base}?tab=squad`} className="flex min-h-10 items-center border-t border-sc-line px-4 text-[13px] font-semibold text-sc-accent hover:underline">
            {subs.length} substitutes
          </Link>
        ))}
    </section>
  );
}

// Squad groups: the provider's position or role, in pitch order for football
// and batting order of roles for cricket; anything else goes last.
const GROUPS = [
  ["Goalkeepers", /^(g|gk|goalkeeper)/i],
  ["Defenders", /^(d|df|defen)/i],
  ["Midfielders", /^(m|mf|midfield)/i],
  ["Forwards", /^(f|fw|a|att|forward|attack|striker)/i],
  ["Wicketkeepers", /keeper|^wk/i],
  ["All-rounders", /all.?round/i],
  ["Batters", /bat/i],
  ["Bowlers", /bowl/i],
];
const groupOf = (position) => GROUPS.find(([, re]) => re.test(position ?? ""))?.[0] ?? "Players";

function Squad({ squad, sport }) {
  const players = squad?.players ?? [];
  if (!players.length) return <p className="border-t border-sc-line px-4 py-12 text-center text-sc-muted">No squad listed for this team yet.</p>;
  const groups = new Map();
  for (const p of [...players].sort((a, b) => (a.shirt_number ?? 999) - (b.shirt_number ?? 999) || a.name.localeCompare(b.name))) {
    const g = groupOf(p.position);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(p);
  }
  const order = [...GROUPS.map(([g]) => g), "Players"];
  return (
    <>
      {squad.season && <p className="border-t border-sc-line px-4 py-2.5 text-[13px] text-sc-muted">Squad for {squad.season}</p>}
      {order
        .filter((g) => groups.has(g))
        .map((g) => (
          <section key={g}>
            <h2 className="flex min-h-[38px] items-center bg-sc-raised px-4 text-[13px] font-bold">
              {g} <span className="ml-1.5 font-medium text-sc-muted">{groups.get(g).length}</span>
            </h2>
            <ul>
              {groups.get(g).map((p) => (
                <PlayerRow key={p.public_id} p={p} sport={sport} />
              ))}
            </ul>
          </section>
        ))}
    </>
  );
}

const ageOf = (dob) => {
  if (!dob) return null;
  const d = new Date(dob);
  const now = new Date();
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) age--;
  return age > 0 && age < 80 ? age : null;
};

// PlayerRow is one squad line; it links to the player page where the site
// has one (football and cricket).
function PlayerRow({ p, sport }) {
  const age = ageOf(p.date_of_birth);
  const body = (
    <>
      <span className="w-6 shrink-0 text-right text-sm tabular-nums text-sc-muted">{p.shirt_number ?? ""}</span>
      <Crest src={p.photo_url} name={p.name} size={32} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{p.name}</p>
        <p className="truncate text-xs text-sc-muted">{[p.position, p.nation, age ? `${age} yrs` : null].filter(Boolean).join(" · ")}</p>
      </div>
    </>
  );
  const cls = "flex min-h-[52px] items-center gap-3 border-t border-sc-line px-4 py-1.5";
  return (
    <li>
      {(sport === "football" || sport === "cricket") && p.public_id ? (
        <Link href={`/${sport}/player/${p.public_id}`} className={`${cls} hover:bg-sc-raised`}>
          {body}
        </Link>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}

// tiles are the record's headline numbers for the sport.
function tiles(rec, sport) {
  const rate = winRate(rec);
  return [
    ["Played", rec.played],
    ["Won", rec.won],
    sport === "football" ? ["Drawn", rec.drawn] : sport === "cricket" ? ["Tied / NR", rec.drawn + rec.nr] : null,
    ["Lost", rec.lost],
    ["Win rate", rate == null ? "–" : `${rate}%`],
  ].filter(Boolean);
}

function Summary({ rec, sport }) {
  if (!rec.played) return <p className="px-4 py-5 text-sc-muted">No finished matches yet.</p>;
  return (
    <dl className="grid grid-cols-3 gap-px bg-sc-line sm:grid-cols-5">
      {tiles(rec, sport).map(([k, v]) => (
        <div key={k} className="bg-sc-surface px-3 py-3 text-center">
          <dt className="text-xs text-sc-muted">{k}</dt>
          <dd className="mt-0.5 text-xl font-extrabold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Stats({ record, sport }) {
  const { overall, competitions, formats } = record;
  if (!overall.played) return <p className="border-t border-sc-line px-4 py-12 text-center text-sc-muted">No finished matches to count yet.</p>;
  const football = sport === "football";
  const cols = football
    ? [["P", "played"], ["W", "won"], ["D", "drawn"], ["L", "lost"], ["GF", "for"], ["GA", "against"]]
    : sport === "cricket"
      ? [["P", "played"], ["W", "won"], ["L", "lost"], ["T/D", "drawn"], ["NR", "nr"]]
      : [["P", "played"], ["W", "won"], ["L", "lost"]];
  const extra = football
    ? [
        ["Goals scored", overall.for],
        ["Goals conceded", overall.against],
        ["Goal difference", `${overall.for - overall.against > 0 ? "+" : ""}${overall.for - overall.against}`],
        ["Clean sheets", overall.cleanSheets],
        ["Goals per match", (overall.for / overall.played).toFixed(1)],
      ]
    : [];

  return (
    <div>
      <h2 className="flex min-h-[38px] items-center bg-sc-raised px-4 text-[13px] font-bold">Overall</h2>
      <Summary rec={overall} sport={sport} />
      {extra.length > 0 && (
        <dl>
          {extra.map(([k, v]) => (
            <div key={k} className="flex justify-between border-t border-sc-line px-4 py-2.5 text-sm">
              <dt className="text-sc-muted">{k}</dt>
              <dd className="font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {formats.length > 1 && <RecordTable title="By format" rows={formats.map((f) => ({ key: f.key, label: f.format, ...f }))} cols={cols} />}
      <RecordTable
        title="By competition"
        rows={competitions.map((c) => ({
          key: c.tournament?.public_id ?? "other",
          label: c.tournament?.name ?? "Other matches",
          logo: c.tournament ? (c.tournament.logo_url ?? null) : undefined,
          href: c.tournament?.public_id ? `/${sport}/league/${c.tournament.public_id}` : null,
          ...c,
        }))}
        cols={cols}
      />
      <p className="border-t border-sc-line px-4 py-3 text-xs text-sc-muted">
        Worked out from the {overall.played} finished {overall.played === 1 ? "match" : "matches"} on Rovicu.
      </p>
    </div>
  );
}

function RecordTable({ title, rows, cols }) {
  return (
    <section>
      <h2 className="flex min-h-[38px] items-center bg-sc-raised px-4 text-[13px] font-bold">{title}</h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-sc-muted">
            <th scope="col" className="px-4 py-2 text-left font-medium">
              <span className="sr-only">Name</span>
            </th>
            {cols.map(([h]) => (
              <th key={h} scope="col" className="w-10 py-2 text-center font-medium last:pr-4">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-sc-line">
              <th scope="row" className="max-w-0 px-4 py-2 text-left font-medium">
                {r.href ? (
                  <Link href={r.href} className="flex min-w-0 items-center gap-2 hover:underline">
                    {r.logo !== undefined && <Crest src={r.logo} name={r.label} size={18} />}
                    <span className="truncate">{r.label}</span>
                  </Link>
                ) : (
                  <span className="block truncate">{r.label}</span>
                )}
              </th>
              {cols.map(([h, k]) => (
                <td key={h} className="py-2 text-center tabular-nums last:pr-4">{r[k]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
