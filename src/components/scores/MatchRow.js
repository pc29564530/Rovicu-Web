import Link from "next/link";
import Crest from "./Crest";
import LocalTime from "./LocalTime";
import { isFinished, isLive } from "@/lib/football";

function Status({ m }) {
  if (isLive(m)) {
    const label =
      m.status === "halftime" ? "HT" : m.current_minute != null ? `${m.current_minute}'` : "Live";
    return (
      <span className="flex items-center gap-1.5 font-semibold text-sc-live">
        <span className="live-dot h-1.5 w-1.5 rounded-full bg-sc-live" aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (isFinished(m)) return <span className="font-medium text-sc-muted">FT</span>;
  if (m.status === "scheduled") return <LocalTime iso={m.start_time} className="font-medium text-white" />;
  return <span className="font-medium text-sc-muted capitalize">{m.status_detail || m.status}</span>;
}

function Side({ team, score, won, lost, showScore }) {
  return (
    <span className={`flex h-6 min-w-0 items-center gap-2 ${lost ? "text-sc-muted" : "text-white"}`}>
      <Crest src={team?.logo_url} name={team?.name} size={18} />
      <span className={`min-w-0 flex-1 truncate ${won ? "font-semibold" : ""}`}>{team?.name ?? "TBD"}</span>
      {showScore && (
        <span className={`min-w-6 shrink-0 whitespace-nowrap text-right tabular-nums ${won ? "font-bold" : "font-medium"}`}>
          {score ?? "–"}
        </span>
      )}
    </span>
  );
}

export function Chevron() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-sc-muted">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

// MatchRow is one line of a fixtures list, linking to the match page. href
// overrides the link; null renders a row that is not a link (a match with no
// page on the site). note is an extra line under the teams, such as a venue.
export default function MatchRow({ m, showDate = false, sport = "football", href, note }) {
  const live = isLive(m);
  const started = live || isFinished(m);
  const winner = m.winner?.public_id;
  const homeWon = winner && winner === m.home_team?.public_id;
  const awayWon = winner && winner === m.away_team?.public_id;
  const to = href === undefined ? `/${sport}/match/${m.public_id}` : href;
  const linked = Boolean(to);
  const Row = linked ? Link : "div";
  return (
    <Row
      {...(linked ? { href: to } : {})}
      className={`flex min-h-14 items-center border-t border-sc-line text-[13px] ${linked ? "transition hover:bg-sc-raised" : ""}`}
      style={live ? { boxShadow: "inset 3px 0 0 var(--color-sc-live)" } : undefined}
    >
      <span className="flex w-[76px] shrink-0 flex-col gap-0.5 py-2 pl-3 text-xs">
        <Status m={m} />
        {showDate && <LocalTime iso={m.start_time} format="date" className="text-sc-muted" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 border-l border-sc-line py-1.5 pl-3 pr-4">
        <Side team={m.home_team} score={m.home_score_text} won={homeWon} lost={awayWon} showScore={started} />
        <Side team={m.away_team} score={m.away_score_text} won={awayWon} lost={homeWon} showScore={started} />
        {m.result_summary && isFinished(m) && sport !== "football" && (
          <span className="truncate pt-0.5 text-xs text-sc-muted">{m.result_summary}</span>
        )}
        {note && <span className="truncate pt-0.5 text-xs text-sc-muted">{note}</span>}
      </span>
    </Row>
  );
}

// TournamentHeader heads a competition's matches, linking to its page unless
// linked is false (a local tournament with no page on the site). standings adds
// a link to its table.
export function TournamentHeader({ tournament, extra, sport = "football", linked = true, standings = false }) {
  if (!tournament) {
    return <div className="flex min-h-[38px] items-center bg-sc-raised px-3 text-[13px] font-bold">Other matches</div>;
  }
  const Head = linked ? Link : "div";
  const head = (
    <Head
      {...(linked ? { href: `/${sport}/league/${tournament.public_id}` } : {})}
      className="flex min-h-11 min-w-0 flex-1 items-center gap-2 bg-sc-raised px-3 text-[13px] hover:text-white"
    >
      <Crest src={tournament.logo_url} name={tournament.name} size={18} />
      <span className="truncate font-bold">{tournament.name}</span>
      <span className="truncate text-xs text-sc-muted">{tournament.country}</span>
      {extra && <span className="ml-auto shrink-0 text-xs text-sc-muted">{extra}</span>}
    </Head>
  );
  if (!standings) return head;
  return (
    <div className="flex items-stretch bg-sc-raised">
      {head}
      <Link
        href={`/${sport}/league/${tournament.public_id}?tab=table`}
        aria-label={`${tournament.name} standings`}
        className="flex shrink-0 items-center pl-1 pr-4 text-[13px] font-semibold text-sc-accent hover:underline"
      >
        Standings
      </Link>
    </div>
  );
}
