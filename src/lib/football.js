// Read-only client for the Rovicu public API (/public/:sport). Every function
// reads football unless given another sport.
// Server-only: the host comes from ROVICU_API_HOST (e.g. api.example.com).

export const SPORTS = [
  ["football", "Football"],
  ["cricket", "Cricket"],
  ["badminton", "Badminton"],
];
export const isSport = (s) => SPORTS.some(([k]) => k === s);

const LIVE_STATUSES = new Set(["live", "halftime", "extra_time", "penalties"]);

function base(sport) {
  const host = process.env.RAILWAY_URL;
  if (!host) throw new Error("RAILWAY_URL is not set");
  const origin = host.startsWith("http") ? host : `https://${host}`;
  return `${origin.replace(/\/$/, "")}/public/${sport}`;
}

// get returns the response's `data`, or `fallback` when the request fails, so
// one missing section never takes a whole page down.
async function get(path, { revalidate = 30, fallback = null, sport = "football" } = {}) {
  try {
    const res = await fetch(`${base(sport)}${path}`, { next: { revalidate } });
    if (!res.ok) return fallback;
    const body = await res.json();
    return body.data ?? fallback;
  } catch {
    return fallback;
  }
}

const isUuid = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export const isLive = (m) => LIVE_STATUSES.has(m?.status);
export const isFinished = (m) => m?.status === "finished";
export const isScheduled = (m) => m?.status === "scheduled";

// Day windows run from midnight India time, where most Rovicu users are.
export const DAY_TZ = "Asia/Kolkata";
const DAY_OFFSET = "+05:30";

export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: DAY_TZ }).format(new Date());
}

export function shiftDay(iso, days) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// country keeps matches of that country's competitions or teams (full English
// name, as the API stores it: "India", "England"). With scope "national" it
// keeps only that country's domestic competitions, matched on the
// tournament's sport entity as the app does.
export function getMatchesByDay(iso, { sport = "football", country = "", scope = "" } = {}) {
  const p = new URLSearchParams({ start_timestamp: `${iso}T00:00:00${DAY_OFFSET}` });
  if (country) p.set("country", country);
  if (scope) p.set("scope", scope);
  return get(`/matches?${p}`, { fallback: [], sport });
}
export const getLiveMatches = (sport = "football") =>
  get("/matches/live", { revalidate: 15, fallback: [], sport });
export const getRecentMatches = (sport = "football") =>
  get("/matches/recent", { revalidate: 120, fallback: [], sport });
export const getUpcomingMatches = (sport = "football") =>
  get("/matches/upcoming", { revalidate: 300, fallback: [], sport });

export const getMatch = (id, sport = "football") =>
  isUuid(id) ? get(`/matches/${id}`, { revalidate: 15, sport }) : null;
// A finished cricket match's scorecard, in the app's shape: { innings: [{
// inning, team, runs, wickets, overs, run_rate, extras, batting, bowling,
// fall_of_wickets }] }, each batting and bowling row with player: { public_id,
// name } (public_id null until the player is matched). Null when unavailable.
export const getScorecard = (id) =>
  isUuid(id) ? get(`/matches/${id}/scorecard`, { revalidate: 300, sport: "cricket" }) : null;
export const getMatchEvents = (id) =>
  isUuid(id) ? get(`/matches/${id}/events`, { revalidate: 15, fallback: [] }) : [];
// getMatchLineups is each team's lineup for a match: [{ team, formation,
// starters, substitutes }]. Football's are its XI and bench; cricket's the
// match squad (all starters, with roles). Empty until they are published.
export const getMatchLineups = (id, sport = "football") =>
  isUuid(id) ? get(`/matches/${id}/lineups`, { revalidate: 60, fallback: [], sport }) : [];
export const getMatchStats = (id) =>
  isUuid(id) ? get(`/matches/${id}/stats`, { revalidate: 30, fallback: [] }) : [];

export const getTournaments = (sport = "football") =>
  get("/tournaments", { revalidate: 3600, fallback: [], sport });
export const getTeams = (sport = "football") => get("/teams", { revalidate: 3600, fallback: [], sport });

export async function getTournament(id, sport = "football") {
  if (!isUuid(id)) return null;
  const all = await getTournaments(sport);
  return all.find((t) => t.public_id === id) ?? null;
}
export const getTournamentMatches = (id, sport = "football") =>
  isUuid(id) ? get(`/tournaments/${id}/matches`, { revalidate: 60, fallback: [], sport }) : [];
export const getStandings = (id, sport = "football") =>
  isUuid(id) ? get(`/tournaments/${id}/standings`, { revalidate: 300, fallback: [], sport }) : [];
export const getSeasons = (id, sport = "football") =>
  isUuid(id) ? get(`/tournaments/${id}/seasons`, { revalidate: 3600, fallback: [], sport }) : [];

// A competition's state from its current season: "live" (ongoing),
// "upcoming", "finished" (completed), or null when unknown. Dates are
// YYYY-MM-DD, or null.
export function seasonState(seasons, today = todayISO()) {
  const s = seasons?.find((x) => x.is_current) ?? seasons?.[0];
  if (!s) return { status: null, start: null, end: null };
  const start = s.start_date?.slice(0, 10) ?? null;
  const end = s.end_date?.slice(0, 10) ?? null;
  let status =
    s.status === "ongoing" ? "live" : s.status === "upcoming" ? "upcoming" : s.status === "completed" ? "finished" : null;
  // Fall back to the dates when the status is missing or unknown.
  if (!status && start && end) status = today < start ? "upcoming" : today > end ? "finished" : "live";
  return { status, start, end };
}

// getSeasonStates maps each tournament's public_id to its seasonState. The
// seasons are read a few at a time, so a long list does not flood the API.
export async function getSeasonStates(tournaments, sport = "football") {
  const out = new Map();
  const today = todayISO();
  const queue = [...tournaments];
  const worker = async () => {
    for (let t = queue.shift(); t; t = queue.shift()) {
      out.set(t.public_id, seasonState(await getSeasons(t.public_id, sport), today));
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  return out;
}

// isNational says a competition belongs to one country, as the app's
// National filter reads it: the tournament's scope when the API sends it,
// else anything not typed international. nationOf is that country: its
// sport entity, else its country field.
export const isNational = (t) => (t?.scope ? t.scope === "national" : !!t && t.type !== "international");
export const nationOf = (t) => t?.nation ?? t?.country ?? null;

// getPlayer is a player's profile. A cricket player's attributes carry role,
// country, batting and bowling styles and career_stats, grouped as
// { batting: { test: { runs: "4512", ... } }, bowling: {...} }.
export const getPlayer = (id, sport = "football") =>
  isUuid(id) ? get(`/players/${id}`, { revalidate: 3600, sport }) : null;

// getTeam is a team's details (/teams/:id). Until the backend serves that,
// the team is looked up in the teams list.
export async function getTeam(id, sport = "football") {
  if (!isUuid(id)) return null;
  const team = await get(`/teams/${id}`, { revalidate: 3600, sport });
  if (team) return team;
  const all = await getTeams(sport);
  return all.find((t) => t.public_id === id) ?? null;
}

// getTeamSquad is a team's current squad: { season, players }, season naming
// the series it is for (cricket), or null when there is none.
export const getTeamSquad = (id, sport = "football") =>
  isUuid(id) ? get(`/teams/${id}/squad`, { revalidate: 3600, sport }) : null;

// getTeamMatches lists a team's matches, earliest first: its latest played
// and its next fixtures. Until the backend serves /teams/:id/matches, they
// come from the live, recent and upcoming lists (about a week each way).
export async function getTeamMatches(id, sport = "football") {
  if (!isUuid(id)) return [];
  const own = await get(`/teams/${id}/matches`, { revalidate: 60, sport });
  if (own) return own;
  const [live, recent, upcoming] = await Promise.all([
    getLiveMatches(sport),
    getRecentMatches(sport),
    getUpcomingMatches(sport),
  ]);
  const has = (m) => m.home_team?.public_id === id || m.away_team?.public_id === id;
  const seen = new Set();
  return [...recent, ...live, ...upcoming]
    .filter((m) => has(m) && !seen.has(m.public_id) && seen.add(m.public_id))
    .sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));
}

// Groups matches by tournament, keeping first-seen order, live groups first.
export function groupByTournament(matches) {
  const groups = new Map();
  for (const m of matches) {
    const key = m.tournament?.public_id ?? "other";
    if (!groups.has(key)) groups.set(key, { tournament: m.tournament, matches: [] });
    groups.get(key).matches.push(m);
  }
  const list = [...groups.values()];
  for (const g of list) g.matches.sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""));
  return list.sort((a, b) => Number(b.matches.some(isLive)) - Number(a.matches.some(isLive)));
}

const norm = (s) =>
  (s ?? "")
    .toString()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

function rank(name, q, short) {
  const n = norm(name);
  if (n === q || norm(short) === q) return 0;
  if (n.startsWith(q)) return 1;
  if (n.split(/\s+/).some((w) => w.startsWith(q))) return 2;
  return n.includes(q) ? 3 : -1;
}

function pick(list, q, nameOf, shortOf, limit) {
  return list
    .map((x) => ({ x, r: rank(nameOf(x), q, shortOf?.(x)) }))
    .filter((e) => e.r >= 0)
    .sort((a, b) => a.r - b.r || nameOf(a.x).localeCompare(nameOf(b.x)))
    .slice(0, limit)
    .map((e) => e.x);
}

// search finds tournaments, teams and matches whose names match q.
export async function search(raw, { limit = 10, sport = "football" } = {}) {
  const q = norm(raw).trim();
  if (q.length < 2) return { tournaments: [], teams: [], matches: [] };
  const [tournaments, teams, live, recent, upcoming] = await Promise.all([
    getTournaments(sport),
    getTeams(sport),
    getLiveMatches(sport),
    getRecentMatches(sport),
    getUpcomingMatches(sport),
  ]);
  const hit = (m) =>
    [m.home_team?.name, m.away_team?.name, m.tournament?.name, m.home_team?.short_name, m.away_team?.short_name]
      .some((s) => norm(s).includes(q));
  const seen = new Set();
  const matches = [...live, ...upcoming, ...recent].filter((m) => {
    if (seen.has(m.public_id) || !hit(m)) return false;
    seen.add(m.public_id);
    return true;
  });
  return {
    tournaments: pick(tournaments, q, (t) => t.name, null, limit),
    teams: pick(teams, q, (t) => t.name, (t) => t.short_name, limit),
    matches: matches.slice(0, limit),
  };
}

// The public API has no gender field yet, so a competition or team is women's
// when its name says so ("Women's Super League", "India W", "Arsenal (W)").
// A gender field on the match, tournament or team, when the API adds one,
// wins over the name.
const WOMEN = /\b(women|womens|women's|ladies|girls|female|feminine|féminine|femenina|femminile|frauen|wsl)\b|\(w\)|\sw$/i;
const genderField = (x) => {
  const g = (x?.gender ?? "").toString().toUpperCase();
  return g === "F" || g === "W" || g === "FEMALE" ? "women" : g === "M" || g === "MALE" ? "men" : null;
};
export function genderOfTournament(t) {
  return genderField(t) ?? (WOMEN.test(t?.name ?? "") ? "women" : "men");
}
export function genderOf(m) {
  const direct = genderField(m) ?? genderField(m?.tournament) ?? genderField(m?.home_team);
  if (direct) return direct;
  return [m?.tournament?.name, m?.home_team?.name, m?.away_team?.name].some((n) => WOMEN.test(n ?? ""))
    ? "women"
    : "men";
}

// Readable labels for the stats the API returns.
export const STAT_LABELS = [
  ["ball_possession", "Ball possession", "%"],
  ["total_shots", "Total shots"],
  ["shots_on_goal", "Shots on target"],
  ["shots_off_goal", "Shots off target"],
  ["blocked_shots", "Blocked shots"],
  ["shots_insidebox", "Shots inside box"],
  ["shots_outsidebox", "Shots outside box"],
  ["corner_kicks", "Corners"],
  ["offsides", "Offsides"],
  ["fouls", "Fouls"],
  ["yellow_cards", "Yellow cards"],
  ["red_cards", "Red cards"],
  ["goalkeeper_saves", "Goalkeeper saves"],
  ["total_passes", "Passes"],
  ["passes_accurate", "Accurate passes"],
  ["expected_goals", "Expected goals (xG)"],
];
