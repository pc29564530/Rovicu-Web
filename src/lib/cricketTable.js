// Cricket competition summaries built from the matches, as the public API has
// no points tables for cricket.

import { isLive } from "./football";

const NO_RESULT = /no result|abandon|tied|\btie\b|draw|drawn/i;

// teamStats lists every team in the matches with its record: played, won,
// lost, no result (ties, draws and abandoned games), points (2 a win, 1 a no
// result), net run rate when every finished game has its innings, and the
// last five results, newest last ("W", "L", "N").
export function teamStats(matches) {
  const teams = new Map();
  const team = (t) => {
    if (!t?.public_id) return null;
    if (!teams.has(t.public_id)) {
      teams.set(t.public_id, {
        team: t, played: 0, won: 0, lost: 0, nr: 0, points: 0,
        runsFor: 0, ballsFaced: 0, runsAgainst: 0, ballsBowled: 0, nrrOk: true, form: [],
      });
    }
    return teams.get(t.public_id);
  };

  const finished = matches
    .filter((m) => m.status === "finished")
    .sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));
  for (const m of matches) {
    team(m.home_team);
    team(m.away_team);
  }

  for (const m of finished) {
    const home = team(m.home_team);
    const away = team(m.away_team);
    if (!home || !away) continue;
    const winner = m.winner?.public_id;
    const noResult = !winner && NO_RESULT.test(m.result_summary ?? m.status_detail ?? "");
    if (!winner && !noResult) continue; // a finished game with no result text yet
    for (const s of [home, away]) {
      s.played++;
      if (noResult) {
        s.nr++;
        s.points++;
        s.form.push("N");
      } else if (s.team.public_id === winner) {
        s.won++;
        s.points += 2;
        s.form.push("W");
      } else {
        s.lost++;
        s.form.push("L");
      }
    }
    addRunRate(m, home, away, noResult);
  }

  return [...teams.values()].map((s) => ({
    team: s.team,
    played: s.played,
    won: s.won,
    lost: s.lost,
    nr: s.nr,
    points: s.points,
    nrr: s.nrrOk && s.ballsFaced > 0 && s.ballsBowled > 0 ? (s.runsFor * 6) / s.ballsFaced - (s.runsAgainst * 6) / s.ballsBowled : null,
    form: s.form.slice(-5),
  }));
}

// Overs as the API writes them (16.3 is 16 overs and 3 balls) in balls.
const balls = (overs) => Math.floor(overs) * 6 + Math.round((overs % 1) * 10);

// addRunRate adds one game's innings to both sides' run-rate totals. A side
// bowled out counts its full quota of overs, as the rules for net run rate
// say; a game without its innings marks both sides' rate unknown. Games with
// no result do not count.
function addRunRate(m, home, away, noResult) {
  if (noResult) return;
  const innings = m.score_detail?.innings ?? [];
  const of = (s) => innings.filter((i) => (i.inning_name ?? "").toLowerCase().startsWith(s.team.name.toLowerCase()));
  const h = of(home);
  const a = of(away);
  if (h.length !== 1 || a.length !== 1) {
    home.nrrOk = away.nrrOk = false;
    return;
  }
  // The quota: 50 overs when an innings went past 20, else 20.
  const quota = innings.some((i) => i.overs > 20) ? 300 : 120;
  const faced = (i) => (i.wickets >= 10 ? quota : balls(i.overs));
  home.runsFor += h[0].runs;
  home.ballsFaced += faced(h[0]);
  home.runsAgainst += a[0].runs;
  home.ballsBowled += faced(a[0]);
  away.runsFor += a[0].runs;
  away.ballsFaced += faced(a[0]);
  away.runsAgainst += h[0].runs;
  away.ballsBowled += faced(h[0]);
}

// pointsTable is teamStats in table order: points, then wins, then net run
// rate, then name.
export function pointsTable(matches) {
  return teamStats(matches).sort(
    (x, y) =>
      y.points - x.points ||
      y.won - x.won ||
      (y.nrr ?? -Infinity) - (x.nrr ?? -Infinity) ||
      x.team.name.localeCompare(y.team.name),
  );
}

// The formats Rovicu shows; anything else counts as "Other".
export const FORMAT = { test: "Test", odi: "ODI", t20: "T20", other: "Other" };

// formatKey is a match's format: test, odi, t20 (T20I included) or other.
export const formatKey = (m) => {
  const type = (m.match_type ?? "").toLowerCase();
  if (type === "t20i") return "t20";
  return type in FORMAT ? type : "other";
};

// seriesSummary describes a two-team series: "India lead the series 2–1",
// "India won the series 3–2", "Series level at 1–1". A tour with more than
// one format gets a line for each: "India won the ODI series 2–1". Empty when
// the competition has another number of teams or nothing has been decided.
export function seriesSummary(matches) {
  if (teamStats(matches).length !== 2) return [];
  const formats = [...new Set(matches.map(formatKey))];
  if (formats.length < 2) {
    const line = seriesLine(matches, "");
    return line ? [line] : [];
  }
  // One line per named format, Test first; matches of another format are
  // left out of the lines.
  return ["test", "odi", "t20"]
    .filter((f) => formats.includes(f))
    .map((f) => seriesLine(matches.filter((m) => formatKey(m) === f), FORMAT[f]))
    .filter(Boolean);
}

function seriesLine(matches, format) {
  const stats = teamStats(matches);
  if (stats.length !== 2) return null;
  const [a, b] = [...stats].sort((x, y) => y.won - x.won);
  if (a.won + b.won + a.nr === 0) return null;
  const over = !matches.some((m) => m.status !== "finished" && m.status !== "cancelled" && m.status !== "abandoned");
  const score = `${a.won}–${b.won}`;
  const series = format ? `${format} series` : "series";
  if (a.won === b.won) {
    const name = format ? `${format} series` : "Series";
    return over ? `${name} drawn ${score}` : `${name} level at ${score}`;
  }
  return over ? `${a.team.name} won the ${series} ${score}` : `${a.team.name} lead the ${series} ${score}`;
}

const FORMAT_ORDER = ["test", "odi", "t20"];

// formatCounts counts the matches of each format, Test first: [{ format:
// "ODI", total, played, live, upcoming }]. A match with no format counts as
// "Other".
export function formatCounts(matches) {
  const groups = new Map();
  for (const m of matches) {
    const key = formatKey(m);
    if (!groups.has(key)) groups.set(key, { key, format: FORMAT[key], total: 0, played: 0, live: 0, upcoming: 0 });
    const g = groups.get(key);
    g.total++;
    if (m.status === "finished") g.played++;
    else if (m.status === "scheduled") g.upcoming++;
    else if (isLive(m)) g.live++;
  }
  const rank = (k) => (FORMAT_ORDER.includes(k) ? FORMAT_ORDER.indexOf(k) : FORMAT_ORDER.length);
  return [...groups.values()].sort((a, b) => rank(a.key) - rank(b.key));
}
