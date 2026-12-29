import Link from "next/link";
import { notFound } from "next/navigation";
import {
  STAT_LABELS,
  getMatch,
  getMatchEvents,
  getMatchLineups,
  getMatchStats,
  getStandings,
  isFinished,
  isLive,
} from "@/lib/football";
import Crest from "@/components/scores/Crest";
import LocalTime from "@/components/scores/LocalTime";
import Standings from "@/components/scores/Standings";
import AutoRefresh from "@/components/scores/AutoRefresh";
import Tabs, { Panel } from "@/components/scores/Tabs";
import Pitch from "@/components/scores/Pitch";

const TABS = [
  ["summary", "Summary"],
  ["lineups", "Lineups"],
  ["stats", "Stats"],
  ["table", "Table"],
];

export async function generateMetadata({ params }) {
  const { id } = await params;
  const m = await getMatch(id);
  if (!m) return { title: "Match — Rovicu" };
  const score = m.home_score_text != null ? ` ${m.home_score_text}-${m.away_score_text} ` : " vs ";
  return {
    title: `${m.home_team?.name}${score}${m.away_team?.name} — ${m.tournament?.name ?? "Football"} | Rovicu`,
    description: `Live score, timeline, lineups and stats for ${m.home_team?.name} vs ${m.away_team?.name}.`,
  };
}

export default async function MatchPage({ params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const m = await getMatch(id);
  if (!m) notFound();
  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab : "summary";
  const started = isLive(m) || isFinished(m);

  return (
    <div className="mx-auto flex max-w-[1080px] flex-col gap-4 px-4 py-4 sm:px-5">
      {isLive(m) && <AutoRefresh seconds={20} />}
      <ScoreHeader m={m} started={started} />
      <div className="overflow-hidden rounded-xl border border-sc-line bg-sc-surface">
        <Tabs
          label="Match sections"
          tabs={TABS}
          current={tab}
          hrefFor={(k) => (k === "summary" ? `/football/match/${id}` : `/football/match/${id}?tab=${k}`)}
        />
        {tab === "summary" && <Summary m={m} started={started} />}
        {tab === "lineups" && <Lineups m={m} />}
        {tab === "stats" && <Stats m={m} started={started} />}
        {tab === "table" && <MatchTable m={m} />}
      </div>
    </div>
  );
}

function ScoreHeader({ m, started }) {
  const live = isLive(m);
  const status = live
    ? m.status === "halftime"
      ? "Half-time"
      : m.current_minute != null
        ? `${m.current_minute}'`
        : "Live"
    : isFinished(m)
      ? "Full-time"
      : m.status === "scheduled"
        ? null
        : m.status_detail;
  const ht = m.score_detail?.ht;
  return (
    <header className="relative overflow-hidden rounded-xl border border-sc-line bg-sc-surface">
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-sc-line px-4 py-2.5 text-xs text-sc-muted">
        {m.tournament && (
          <Link href={`/football/league/${m.tournament.public_id}`} className="flex items-center gap-1.5 font-semibold text-white hover:underline">
            <Crest src={m.tournament.logo_url} name={m.tournament.name} size={16} />
            {m.tournament.name}
          </Link>
        )}
        {m.round && <span>· {m.round}</span>}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 py-6 sm:px-8">
        <TeamBlock team={m.home_team} />
        <div className="flex min-w-[110px] flex-col items-center gap-1 text-center">
          {started ? (
            <p className="text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl">
              {m.home_score_text ?? 0}
              <span className="px-2 text-sc-muted">-</span>
              {m.away_score_text ?? 0}
            </p>
          ) : (
            <p className="text-2xl font-extrabold sm:text-3xl">
              <LocalTime iso={m.start_time} />
            </p>
          )}
          {status && (
            <p className={`flex items-center gap-1.5 text-sm font-semibold ${live ? "text-sc-live" : "text-sc-muted"}`}>
              {live && <span className="live-dot h-2 w-2 rounded-full bg-sc-live" aria-hidden="true" />}
              {status}
            </p>
          )}
          {!started && <LocalTime iso={m.start_time} format="date" className="text-sm text-sc-muted" />}
          {started && ht && (
            <p className="text-xs text-sc-muted">
              HT {ht.home}-{ht.away}
            </p>
          )}
        </div>
        <TeamBlock team={m.away_team} />
      </div>
    </header>
  );
}

function TeamBlock({ team }) {
  return (
    <Link href={`/football/team/${team?.public_id}`} className="flex min-w-0 flex-col items-center gap-2 text-center hover:underline">
      <Crest src={team?.logo_url} name={team?.name} size={56} />
      <h2 className="line-clamp-2 text-base font-bold leading-tight sm:text-xl">{team?.name ?? "TBD"}</h2>
    </Link>
  );
}

const EVENT_LABEL = {
  goal: "Goal",
  own_goal: "Own goal",
  penalty: "Penalty",
  missed_penalty: "Missed penalty",
  yellow_card: "Yellow card",
  red_card: "Red card",
  second_yellow: "Second yellow",
  substitution: "Substitution",
  var: "VAR",
};

function EventIcon({ type, detail }) {
  if (type === "yellow_card") return <span aria-hidden="true" className="inline-block h-4 w-3 rounded-sm bg-yellow-400" />;
  if (type === "red_card" || type === "second_yellow")
    return <span aria-hidden="true" className="inline-block h-4 w-3 rounded-sm bg-red-500" />;
  if (type === "substitution")
    return (
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 4v14m0 0-3-3m3 3 3-3" stroke="#ff6b6b" />
        <path d="M17 20V6m0 0-3 3m3-3 3 3" stroke="#3ecf8e" />
      </svg>
    );
  if (type === "var") return <span className="rounded bg-sc-raised px-1 text-[10px] font-bold">VAR</span>;
  const own = /own/i.test(detail ?? "");
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={own ? "#ff6b6b" : "#ffffff"} strokeWidth="1.8">
      <circle cx="12" cy="12" r="9" />
      <path d="m12 7 4 3-1.5 4.5h-5L8 10z" fill={own ? "#ff6b6b" : "#ffffff"} />
    </svg>
  );
}

async function Summary({ m, started }) {
  const events = started ? await getMatchEvents(m.public_id) : [];
  const shown = events.filter((e) => !e.is_cancelled).sort((a, b) => a.minute - b.minute || (a.added_time ?? 0) - (b.added_time ?? 0));
  const goals = shown.filter((e) => e.incident_type === "goal" || e.incident_type === "own_goal" || e.incident_type === "penalty");
  const htIndex = shown.findIndex((e) => e.period !== "first_half");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-4 md:grid-cols-[minmax(0,1fr)_300px]">
      <Panel title="Timeline" className="bg-sc-bg">
        {!started ? (
          <p className="px-4 pb-6 pt-2 text-sc-muted">The timeline starts at kick-off.</p>
        ) : shown.length === 0 ? (
          <p className="px-4 pb-6 pt-2 text-sc-muted">No events yet.</p>
        ) : (
          <ol className="pb-2">
            {shown.map((e, i) => (
              <li key={e.public_id}>
                {i === htIndex && i > 0 && <PeriodMarker text="Half-time" />}
                <EventRow e={e} />
              </li>
            ))}
            {isFinished(m) && <PeriodMarker text={`Full-time ${m.home_score_text}-${m.away_score_text}`} />}
          </ol>
        )}
      </Panel>
      <div className="flex flex-col gap-4">
        {goals.length > 0 && (
          <Panel title="Goals" className="bg-sc-bg">
            <ul className="grid grid-cols-2 gap-x-3 px-4 pb-4 text-[13px]">
              {["home", "away"].map((side) => (
                <li key={side} className={side === "away" ? "text-right" : ""}>
                  {goals
                    .filter((g) => g.side === side)
                    .map((g) => (
                      <p key={g.public_id} className="truncate">
                        {g.player_name} <span className="text-sc-muted">{fmtMinute(g)}</span>
                      </p>
                    ))}
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel title="Match info" className="bg-sc-bg">
          <dl className="flex flex-col gap-3 px-4 pb-4 text-[13px]">
            <Info label="Kick-off">
              <LocalTime iso={m.start_time} format="long" />
            </Info>
            {m.venue_name && (
              <Info label="Stadium">
                {m.venue_name}
                {m.venue_city ? `, ${m.venue_city}` : ""}
              </Info>
            )}
            {m.tournament && <Info label="Competition">{m.tournament.name}</Info>}
            {m.season?.name && <Info label="Season">{m.season.name}</Info>}
          </dl>
        </Panel>
      </div>
    </div>
  );
}

function Info({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-sc-muted">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

function PeriodMarker({ text }) {
  return (
    <p className="mx-4 my-2 rounded-md bg-sc-raised py-1.5 text-center text-xs font-semibold text-sc-muted">{text}</p>
  );
}

const fmtMinute = (e) => `${e.minute}${e.added_time ? `+${e.added_time}` : ""}'`;

function EventRow({ e }) {
  const away = e.side === "away";
  const sub = e.incident_type === "substitution";
  const main = (
    <span className={`flex min-w-0 flex-col ${away ? "items-start text-left" : "items-end text-right"}`}>
      <span className="truncate font-semibold">{e.player_name ?? EVENT_LABEL[e.incident_type]}</span>
      {e.related_player_name && (
        <span className="truncate text-xs text-sc-muted">
          {sub ? `Off: ${e.related_player_name}` : `Assist: ${e.related_player_name}`}
        </span>
      )}
      {!e.related_player_name && e.metadata?.detail && !/^(Normal Goal|Yellow Card|Red Card)$/.test(e.metadata.detail) && (
        <span className="truncate text-xs text-sc-muted">{e.metadata.detail}</span>
      )}
    </span>
  );
  return (
    <div className="grid min-h-12 grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)] items-center gap-2 px-4 py-1.5 text-[13px]">
      <div className="flex min-w-0 items-center justify-end gap-2">
        {!away && (
          <>
            {main}
            <EventIcon type={e.incident_type} detail={e.metadata?.detail} />
          </>
        )}
      </div>
      <span className="justify-self-center rounded-full bg-sc-raised px-2 py-0.5 text-xs font-bold tabular-nums">{fmtMinute(e)}</span>
      <div className="flex min-w-0 items-center gap-2">
        {away && (
          <>
            <EventIcon type={e.incident_type} detail={e.metadata?.detail} />
            {main}
          </>
        )}
      </div>
      <span className="sr-only">{EVENT_LABEL[e.incident_type] ?? e.incident_type}</span>
    </div>
  );
}

async function Lineups({ m }) {
  const lineups = await getMatchLineups(m.public_id);
  if (lineups.length < 2) {
    return <p className="px-4 py-12 text-center text-sc-muted">Lineups are usually announced about an hour before kick-off.</p>;
  }
  console.log("Line up: ", lineups)
  const home = lineups.find((l) => l.team?.public_id === m.home_team?.public_id) ?? lineups[0];
  const away = lineups.find((l) => l !== home) ?? lineups[1];
  return (
    <div className="flex flex-col gap-4 p-4">
      <Pitch home={home} away={away} />
      <div className="grid gap-4 sm:grid-cols-2">
        {[home, away].map((l) => (
          <Panel key={l.team?.public_id} title={`${l.team?.name} · Substitutes`} className="bg-sc-bg">
            <ul className="pb-2">
              {(l.substitutes ?? []).map((p) => (
                <li key={p.player_public_id ?? p.name}>
                  <Link
                    href={`/football/player/${p.player_public_id}`}
                    className="flex min-h-10 items-center gap-3 border-t border-sc-line px-4 hover:bg-sc-raised"
                  >
                    <span className="w-6 text-right text-xs font-bold tabular-nums text-sc-muted">{p.shirt_number}</span>
                    <span className="flex-1 truncate font-medium">{p.name}</span>
                    <span className="text-xs text-sc-muted">{{ G: "GK", D: "DEF", M: "MID", F: "FWD" }[p.position] ?? p.position}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </div>
  );
}

async function Stats({ m, started }) {
  const stats = started ? await getMatchStats(m.public_id) : [];
  const home = stats.find((s) => s.team?.public_id === m.home_team?.public_id && s.period === "all") ?? stats[0];
  const away = stats.find((s) => s.team?.public_id === m.away_team?.public_id && s.period === "all") ?? stats[1];
  if (!home || !away) {
    return <p className="px-4 py-12 text-center text-sc-muted">Stats appear once the match is under way.</p>;
  }
  const rows = STAT_LABELS.filter(([k]) => home.stats?.[k] != null || away.stats?.[k] != null);
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-4 px-4 py-5">
      <div className="flex items-center justify-between text-sm font-bold">
        <span className="flex items-center gap-2">
          <Crest src={m.home_team?.logo_url} name={m.home_team?.name} size={22} />
          {m.home_team?.short_name || m.home_team?.name}
        </span>
        <span className="flex items-center gap-2">
          {m.away_team?.short_name || m.away_team?.name}
          <Crest src={m.away_team?.logo_url} name={m.away_team?.name} size={22} />
        </span>
      </div>
      {rows.map(([key, label, unit = ""]) => {
        const a = Number(home.stats?.[key] ?? 0);
        const b = Number(away.stats?.[key] ?? 0);
        const total = a + b || 1;
        const lead = a === b ? null : a > b ? "home" : "away";
        return (
          <div key={key} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[13px]">
              <span className={`min-w-10 rounded-full px-2 py-0.5 text-center font-bold tabular-nums ${lead === "home" ? "bg-sc-accent text-sc-bg" : ""}`}>
                {a}
                {unit}
              </span>
              <span className="text-sc-muted">{label}</span>
              <span className={`min-w-10 rounded-full px-2 py-0.5 text-center font-bold tabular-nums ${lead === "away" ? "bg-white text-sc-bg" : ""}`}>
                {b}
                {unit}
              </span>
            </div>
            <div className="flex h-1.5 gap-1" aria-hidden="true">
              <span className="flex flex-1 justify-end overflow-hidden rounded-full bg-sc-raised">
                <span className="h-full rounded-full bg-sc-accent" style={{ width: `${(a / total) * 100}%` }} />
              </span>
              <span className="flex flex-1 overflow-hidden rounded-full bg-sc-raised">
                <span className="h-full rounded-full bg-white" style={{ width: `${(b / total) * 100}%` }} />
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

async function MatchTable({ m }) {
  if (!m.tournament) return <p className="px-4 py-12 text-center text-sc-muted">No table for this match.</p>;
  const rows = await getStandings(m.tournament.public_id);
  return (
    <div className="py-2">
      <Standings rows={rows} highlight={[m.home_team?.public_id, m.away_team?.public_id]} />
    </div>
  );
}
