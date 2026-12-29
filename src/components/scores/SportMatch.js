import Link from "next/link";
import { notFound } from "next/navigation";
import { getMatch, getScorecard, getTournamentMatches, isFinished, isLive } from "@/lib/football";
import Crest from "./Crest";
import LocalTime from "./LocalTime";
import MatchRow from "./MatchRow";
import AutoRefresh from "./AutoRefresh";
import Tabs from "./Tabs";

// The match type as the API stores it, written out.
const FORMAT = {
  t20: "T20",
  t20i: "T20I",
  t10: "T10",
  odi: "ODI",
  test: "Test",
  ms: "Men's singles",
  ws: "Women's singles",
  md: "Men's doubles",
  wd: "Women's doubles",
  xd: "Mixed doubles",
};
const formatOf = (m) => (m.match_type ? (FORMAT[m.match_type.toLowerCase()] ?? m.match_type) : null);

export async function matchMetadata(sport, params) {
  const { id } = await params;
  const m = await getMatch(id, sport);
  if (!m) return { title: "Match — Rovicu" };
  const vs = `${m.home_team?.name ?? "TBD"} vs ${m.away_team?.name ?? "TBD"}`;
  return {
    title: `${vs} — ${m.tournament?.name ?? sport} | Rovicu`,
    description: m.result_summary
      ? `${vs}: ${m.result_summary}. Score and match details on Rovicu.`
      : `Live score and match details for ${vs}.`,
  };
}

// SportMatch is the match page of a cricket or badminton match: the score,
// then the summary and, for a finished cricket match, the scorecard.
export default async function SportMatch({ sport, params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const m = await getMatch(id, sport);
  if (!m) notFound();

  const live = isLive(m);
  const cricket = sport === "cricket";
  const tabs = [["summary", "Summary"], ...(cricket ? [["scorecard", "Scorecard"]] : [])];
  const tab = tabs.some(([k]) => k === sp.tab) ? sp.tab : "summary";
  const base = `/${sport}/match/${id}`;

  const [card, more] = await Promise.all([
    cricket && tab === "scorecard" && isFinished(m) ? getScorecard(id) : null,
    tab === "summary" && m.tournament ? getTournamentMatches(m.tournament.public_id, sport) : [],
  ]);

  return (
    <div className="mx-auto flex max-w-[1080px] flex-col gap-4 px-4 py-4 sm:px-5">
      {live && <AutoRefresh seconds={30} />}
      <ScoreHeader m={m} sport={sport} />
      <div className="overflow-hidden rounded-xl border border-sc-line bg-sc-surface">
        {tabs.length > 1 && (
          <Tabs label="Match sections" tabs={tabs} current={tab} hrefFor={(k) => (k === "summary" ? base : `${base}?tab=${k}`)} />
        )}
        {tab === "summary" && <Summary m={m} sport={sport} more={more} />}
        {tab === "scorecard" && <Scorecard m={m} card={card} />}
      </div>
    </div>
  );
}

function ScoreHeader({ m, sport }) {
  const live = isLive(m);
  const started = live || isFinished(m);
  const winner = m.winner?.public_id;
  const side = (team) => (winner ? (winner === team?.public_id ? "won" : "lost") : null);
  const status = live ? "Live" : isFinished(m) ? (m.result_summary && sport === "cricket" ? null : "Finished") : m.status === "scheduled" ? null : m.status_detail || m.status;
  const games = m.score_detail?.games ?? [];

  return (
    <header className="overflow-hidden rounded-xl border border-sc-line bg-sc-surface">
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-sc-line px-4 py-2.5 text-xs text-sc-muted">
        {m.tournament && (
          <Link
            href={`/${sport}/league/${m.tournament.public_id}`}
            className="flex items-center gap-1.5 font-semibold text-white hover:underline"
          >
            <Crest src={m.tournament.logo_url} name={m.tournament.name} size={16} />
            {m.tournament.name}
          </Link>
        )}
        {[m.round, formatOf(m)].filter(Boolean).map((x) => (
          <span key={x}>· {x}</span>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 px-3 py-6 sm:px-8">
        <TeamBlock sport={sport} team={m.home_team} score={started && sport === "cricket" ? m.home_score_text : null} result={side(m.home_team)} />
        <div className="flex min-w-[96px] flex-col items-center gap-1 self-center text-center">
          {started && sport !== "cricket" ? (
            <p className="text-4xl font-extrabold tabular-nums tracking-tight sm:text-5xl">
              {m.home_score_text ?? 0}
              <span className="px-2 text-sc-muted">-</span>
              {m.away_score_text ?? 0}
            </p>
          ) : started ? (
            <p className="text-lg font-bold text-sc-muted">vs</p>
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
          {games.length > 0 && (
            <p className="text-xs tabular-nums text-sc-muted">{games.map((g) => `${g.home}-${g.away}`).join(", ")}</p>
          )}
        </div>
        <TeamBlock sport={sport} team={m.away_team} score={started && sport === "cricket" ? m.away_score_text : null} result={side(m.away_team)} />
      </div>

      {sport === "cricket" && (m.result_summary || (live && m.status_detail)) && (
        <p className={`border-t border-sc-line px-4 py-3 text-center text-sm font-semibold ${live ? "text-sc-live" : ""}`}>
          {m.result_summary || m.status_detail}
        </p>
      )}
    </header>
  );
}

// TeamBlock is one side of the header; a cricket score sits under the name,
// with the overs smaller: "169/5 (16.3)".
function TeamBlock({ sport, team, score, result }) {
  const [runs, overs] = score ? score.split(/\s(?=\()/) : [];
  return (
    <div className={`flex min-w-0 flex-col items-center gap-2 text-center ${result === "lost" ? "opacity-70" : ""}`}>
      {team?.public_id ? (
        <Link href={`/${sport}/team/${team.public_id}`} className="flex min-w-0 flex-col items-center gap-2 hover:underline">
          <Crest src={team.logo_url} name={team.name} size={56} />
          <h2 className="line-clamp-2 text-base font-bold leading-tight sm:text-xl">{team.name}</h2>
        </Link>
      ) : (
        <>
          <Crest src={team?.logo_url} name={team?.name} size={56} />
          <h2 className="line-clamp-2 text-base font-bold leading-tight sm:text-xl">{team?.name ?? "TBD"}</h2>
        </>
      )}
      {score && (
        <p className="tabular-nums">
          <span className="text-2xl font-extrabold sm:text-3xl">{runs}</span>
          {overs && <span className="ml-1 text-sm text-sc-muted">{overs}</span>}
        </p>
      )}
    </div>
  );
}

function Summary({ m, sport, more }) {
  const innings = m.score_detail?.innings ?? [];
  const games = m.score_detail?.games ?? [];
  const venue = [m.venue_name, m.venue_city, m.venue_country].filter(Boolean).join(", ");
  const info = [
    ["Competition", m.tournament?.name],
    ["Season", m.season?.name],
    ["Round", m.round || m.stage],
    ["Format", formatOf(m)],
    ["Starts", m.start_time ? <LocalTime key="t" iso={m.start_time} format="long" /> : null],
    ["Venue", venue],
  ].filter(([, v]) => v);

  // The competition's other matches nearest this one in time.
  const at = Date.parse(m.start_time ?? "") || 0;
  const others = more
    .filter((x) => x.public_id !== m.public_id)
    .sort((a, b) => Math.abs(Date.parse(a.start_time) - at) - Math.abs(Date.parse(b.start_time) - at))
    .slice(0, 6)
    .sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="md:border-r md:border-sc-line">
        {innings.length > 0 && (
          <Section title="Innings">
            {innings.map((i) => (
              <div key={i.inning_number} className="flex min-h-12 items-center justify-between gap-3 border-t border-sc-line px-4 text-sm">
                <span className="min-w-0 truncate">{i.inning_name ?? `Innings ${i.inning_number}`}</span>
                <span className="shrink-0 tabular-nums">
                  <strong className="font-bold">
                    {i.runs}/{i.wickets}
                  </strong>
                  {i.overs != null && <span className="ml-1 text-sc-muted">({i.overs} ov)</span>}
                </span>
              </div>
            ))}
          </Section>
        )}
        {games.length > 0 && <Games m={m} games={games} />}
        <Section title="Match info">
          <dl>
            {info.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 border-t border-sc-line px-4 py-3 text-sm">
                <dt className="text-sc-muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
      <div>
        {others.length > 0 && (
          <Section title={`More from ${m.tournament.name}`}>
            {others.map((x) => (
              <MatchRow key={x.public_id} m={x} sport={sport} showDate />
            ))}
          </Section>
        )}
      </div>
    </div>
  );
}

// Games is a badminton match's games, each side's points.
function Games({ m, games }) {
  const cell = "w-12 text-center tabular-nums";
  return (
    <Section title="Games">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-t border-sc-line text-xs text-sc-muted">
            <th scope="col" className="px-4 py-2 text-left font-medium">
              Player
            </th>
            {games.map((g) => (
              <th key={g.game} scope="col" className={`${cell} font-medium`}>
                G{g.game}
              </th>
            ))}
            <th scope="col" className="w-4" />
          </tr>
        </thead>
        <tbody>
          {[
            ["home", m.home_team],
            ["away", m.away_team],
          ].map(([k, team]) => (
            <tr key={k} className="border-t border-sc-line">
              <th scope="row" className="max-w-0 truncate px-4 py-3 text-left font-semibold">
                {team?.name ?? "TBD"}
              </th>
              {games.map((g) => {
                const won = g.finished && g[k] > g[k === "home" ? "away" : "home"];
                return (
                  <td key={g.game} className={`${cell} ${won ? "font-bold" : "text-sc-muted"}`}>
                    {g[k]}
                  </td>
                );
              })}
              <td />
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  );
}

function Scorecard({ m, card }) {
  if (!isFinished(m)) {
    return (
      <p className="px-4 py-12 text-center text-sc-muted">
        {isLive(m) ? "The full scorecard is published when the match ends." : "The scorecard appears once the match has been played."}
      </p>
    );
  }
  const innings = card?.innings ?? [];
  if (innings.length === 0) {
    return <p className="px-4 py-12 text-center text-sc-muted">No scorecard is available for this match.</p>;
  }
  return innings.map((i) => (
    <section key={i.inning_number}>
      <h2 className="flex min-h-[44px] items-center justify-between gap-3 bg-sc-raised px-4 text-sm font-bold">
        <span className="flex min-w-0 items-center gap-2">
          <Crest src={i.team?.logo_url} name={i.team?.name} size={18} />
          <span className="truncate">{i.team?.name ?? `Innings ${i.inning}`}</span>
        </span>
        <span className="shrink-0 tabular-nums">
          {i.score}/{i.wickets} <span className="font-medium text-sc-muted">({i.overs} ov)</span>
        </span>
      </h2>
      {i.batting.length === 0 && i.bowling.length === 0 ? (
        <p className="border-t border-sc-line px-4 py-4 text-sc-muted">
          Run rate {i.run_rate?.toFixed(2) ?? "–"}. The batting and bowling cards are not available for this innings.
        </p>
      ) : (
        <>
          {i.batting.length > 0 && <Batting rows={i.batting} extras={i.extras} total={`${i.runs}/${i.wickets} (${i.overs} ov)`} />}
          {i.bowling.length > 0 && <Bowling rows={i.bowling} />}
          {i.fall_of_wickets.length > 0 && (
            <p className="border-t border-sc-line px-4 py-3 text-xs leading-relaxed text-sc-muted">
              <strong className="font-semibold text-white">Fall of wickets: </strong>
              {i.fall_of_wickets
                .map((w) => `${w.team_score ?? "?"}-${w.wicket_number} (${w.batsman_name}${w.balls != null ? `, ${Math.floor(w.balls / 6)}.${w.balls % 6} ov` : ""})`)
                .join(", ")}
            </p>
          )}
        </>
      )}
    </section>
  ));
}

const num = "w-11 px-1 text-right tabular-nums";

// PlayerName is a scorecard row's player, linked to the player page once the
// API has matched the row to a player (player.public_id is null until then).
function PlayerName({ player }) {
  console.log("Player: ", player?.player_public_id)
  if (!player?.player_public_id) return player?.player_name;
  return (
    <Link href={`/cricket/player/${player.player_public_id}`} className="hover:text-sc-accent hover:underline">
      {player.player_name}
    </Link>
  );
}

function Batting({ rows, extras, total }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[440px] text-sm">
        <thead>
          <tr className="border-t border-sc-line text-xs text-sc-muted">
            <th scope="col" className="px-4 py-2 text-left font-medium">Batter</th>
            {["R", "B", "4s", "6s", "SR"].map((h) => (
              <th key={h} scope="col" className={`${num} font-medium last:pr-4`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((b, n) => (
            <tr key={b.public_id} className="border-t border-sc-line">
              <th scope="row" className="px-4 py-2 text-left font-normal">
                <span className="block font-semibold">
                  <PlayerName player={b} />
                  {b.is_batting && <span className="text-sc-accent">{b.is_striker ? " *" : ""}</span>}
                </span>
                <span className="block text-xs text-sc-muted">{b.is_out ? b.dismissal_text || "out" : b.is_batting ? "batting" : "not out"}</span>
              </th>
              <td className={`${num} font-bold`}>{b.runs}</td>
              <td className={num}>{b.balls}</td>
              <td className={num}>{b.fours}</td>
              <td className={num}>{b.sixes}</td>
              <td className={`${num} pr-4`}>{b.balls ? ((b.runs * 100) / b.balls).toFixed(1) : "–"}</td>
            </tr>
          ))}
          <tr className="border-t border-sc-line">
            <th scope="row" className="px-4 py-2 text-left font-normal text-sc-muted">Extras</th>
             <td className={num}>{extras}</td>
            <td colSpan={4} />
          </tr>
          <tr className="border-t border-sc-line font-bold">
            <th scope="row" className="px-4 py-2 text-left">Total</th>
            <td colSpan={5} className="px-4 text-right tabular-nums">{total}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Bowling({ rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[440px] text-sm">
        <thead>
          <tr className="border-t border-sc-line text-xs text-sc-muted">
            <th scope="col" className="px-4 py-2 text-left font-medium">Bowler</th>
            {["O", "M", "R", "W", "Econ"].map((h) => (
              <th key={h} scope="col" className={`${num} font-medium last:pr-4`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.public_id} className="border-t border-sc-line">
              <th scope="row" className="px-4 py-2 text-left font-semibold">
                <PlayerName player={b} />
              </th>
              <td className={num}>{`${Math.floor(b.balls / 6)}${b.balls % 6 ? `.${b.balls % 6}` : ""}`}</td>
              <td className={num}>{b.maidens}</td>
              <td className={num}>{b.runs}</td>
              <td className={`${num} font-bold`}>{b.wickets}</td>
              <td className={`${num} pr-4`}>{b.balls ? ((b.runs * 6) / b.balls).toFixed(2) : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section>
      <h2 className="flex min-h-[38px] items-center bg-sc-raised px-4 text-[13px] font-bold">{title}</h2>
      {children}
    </section>
  );
}
