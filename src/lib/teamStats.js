// A team's record, worked out from its matches (the public API has no team
// statistics): results, goals for football, by competition and, for cricket,
// by format.
import { isFinished } from "./football";
import { FORMAT, formatKey } from "./cricketTable";

// resultOf is the team's result in a finished match: W, D (draw or tie), L,
// or N (no result), from the winner the API names.
export function resultOf(m, teamId) {
  if (!isFinished(m)) return null;
  if (m.winner?.public_id) return m.winner.public_id === teamId ? "W" : "L";
  const text = (m.result_summary ?? m.status_detail ?? "").toLowerCase();
  if (/no result|abandon/.test(text)) return "N";
  // Football has no winner on a draw; cricket only on a tie or draw.
  return "D";
}

// goals reads a football score text ("2", "3 (4)") as a number, or null.
const goals = (text) => {
  const n = parseInt(text ?? "", 10);
  return Number.isFinite(n) ? n : null;
};

const blank = () => ({ played: 0, won: 0, drawn: 0, lost: 0, nr: 0, for: 0, against: 0, cleanSheets: 0 });

function add(rec, m, teamId, sport) {
  const r = resultOf(m, teamId);
  if (!r) return;
  rec.played++;
  if (r === "W") rec.won++;
  else if (r === "L") rec.lost++;
  else if (r === "D") rec.drawn++;
  else rec.nr++;
  if (sport === "football") {
    const home = m.home_team?.public_id === teamId;
    const own = goals(home ? m.home_score_text : m.away_score_text);
    const opp = goals(home ? m.away_score_text : m.home_score_text);
    if (own != null) rec.for += own;
    if (opp != null) {
      rec.against += opp;
      if (opp === 0) rec.cleanSheets++;
    }
  }
}

// winRate is the share of decided-or-drawn matches won, as a whole percent.
export const winRate = (rec) => {
  const n = rec.played - rec.nr;
  return n > 0 ? Math.round((rec.won / n) * 100) : null;
};

// teamRecord is the team's overall record, by competition (most played
// first), by format for cricket, and its last five results, latest last.
export function teamRecord(matches, teamId, sport) {
  const done = matches.filter(isFinished).sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));
  const overall = blank();
  const byComp = new Map();
  const byFormat = new Map();
  for (const m of done) {
    add(overall, m, teamId, sport);
    const key = m.tournament?.public_id ?? "other";
    if (!byComp.has(key)) byComp.set(key, { tournament: m.tournament, ...blank() });
    add(byComp.get(key), m, teamId, sport);
    if (sport === "cricket") {
      const f = formatKey(m);
      if (!byFormat.has(f)) byFormat.set(f, { key: f, format: FORMAT[f], ...blank() });
      add(byFormat.get(f), m, teamId, sport);
    }
  }
  const form = done.slice(-5).map((m) => ({ match: m, result: resultOf(m, teamId) }));
  return {
    overall,
    competitions: [...byComp.values()].sort((a, b) => b.played - a.played),
    formats: [...byFormat.values()].sort((a, b) => b.played - a.played),
    form,
  };
}
