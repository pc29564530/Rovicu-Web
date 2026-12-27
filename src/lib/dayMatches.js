import { headers } from "next/headers";
import { getLiveMatches, getMatchesByDay, isLive, isNational, todayISO } from "./football";
import { countryFromCode } from "./countries";

// What Home and Explore share: a day's matches under the All / Live / Nearby /
// National filter, and the order competitions are listed in. Server-only.

// The match filters, in the order they are shown.
export const SHOW = [
  ["all", "All"],
  ["live", "Live"],
  ["nearby", "Nearby"],
  ["national", "National"],
];

// Competitions listed first, in this order; the rest follow by name.
const PINNED = [
  "Premier League",
  "La Liga",
  "Serie A",
  "Bundesliga",
  "Ligue 1",
  "UEFA Champions League",
  "UEFA Europa League",
  "Indian Super League",
  "I-League",
  "World Cup",
  "Indian Premier League",
  "All England Open",
];
export const pinRank = (name) => {
  const i = PINNED.indexOf(name);
  return i === -1 ? PINNED.length : i;
};

// byImportance sorts groupByTournament's groups: those with a live match
// first, then the pinned competitions, then by name.
export function byImportance(a, b) {
  const la = a.matches.some(isLive), lb = b.matches.some(isLive);
  if (la !== lb) return la ? -1 : 1;
  return pinRank(a.tournament?.name) - pinRank(b.tournament?.name) || (a.tournament?.name ?? "").localeCompare(b.tournament?.name ?? "");
}

// The country National opens on: the one picked, else the visitor's from
// Cloudflare's header, else India.
export async function nationalCountry(picked) {
  return picked || countryFromCode((await headers()).get("cf-ipcountry")) || "India";
}

// getDayMatches is a sport's matches on a day. Nearby is empty here, as the
// browser loads it from the visitor's location. Today also has every match
// being played now, whichever day it started (a Test match, a late kick-off).
//
// National asks for scope=national, which keeps only that country's
// domestic competitions as the app does. The filter below covers an API
// without scope, whose country filter also lets in internationals played
// by that country's team ("Sri Lanka tour of India").
export async function getDayMatches({ sport, date, show, country }) {
  if (show === "nearby") return [];
  if (show !== "national") {
    const [day, live] = await Promise.all([
      getMatchesByDay(date, { sport }),
      date === todayISO() ? getLiveMatches(sport) : [],
    ]);
    const listed = new Set(day.map((m) => m.public_id));
    return [...day, ...live.filter((m) => !listed.has(m.public_id))];
  }
  const matches = await getMatchesByDay(date, { sport, country, scope: "national" });
  return matches.filter((m) => isNational(m.tournament));
}
