import Link from "next/link";
import { SPORTS, getLiveMatches, getTournaments, groupByTournament, isLive, isSport, todayISO } from "@/lib/football";
import { SHOW, byImportance, getDayMatches, nationalCountry } from "@/lib/dayMatches";
import { COUNTRIES } from "@/lib/countries";
import AutoRefresh from "../scores/AutoRefresh";
import NationalFilter from "../scores/CountryPicker";
import { Pill } from "../scores/Explore";
import MatchRow, { TournamentHeader } from "../scores/MatchRow";
import NearbyMatches from "../scores/NearbyMatches";
import SportIcon from "../scores/SportIcon";
import HomeDate from "./HomeDate";

// Home is a taster: a few competitions, a few matches each. Explore has all.
const MAX_GROUPS = 3;
const MAX_MATCHES = 4;

// HomeMatches is Home's match box: real matches by sport, day and filter.
// Its links always carry ?sport=, which is how the page tells them from old
// links to the scores that used to live on "/".
export default async function HomeMatches({ sp }) {
  const today = todayISO();
  const sport = isSport(sp.sport) ? sp.sport : "football";
  const show = SHOW.some(([k]) => k === sp.show) ? sp.show : "all";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") ? sp.date : today;
  const picked = typeof sp.country === "string" ? sp.country : "";
  const country = show === "national" ? await nationalCountry(picked) : "";

  // query is the filters as a query string, less the defaults.
  const query = (s) => {
    const p = new URLSearchParams();
    if (s.show !== "all") p.set("show", s.show);
    if (s.show === "national" && s.country) p.set("country", s.country);
    if (s.date !== today) p.set("date", s.date);
    return p.toString().replace("%7Bdate%7D", "{date}").replace("%7Bcountry%7D", "{country}");
  };
  const href = (over = {}) => {
    const s = { sport, show, date, country, ...over };
    const q = query(s);
    return `/?sport=${s.sport}${q ? `&${q}` : ""}`;
  };
  const q = query({ show, date, country });
  const viewAll = `${sport === "football" ? "/explore" : `/${sport}`}${q ? `?${q}` : ""}`;

  const [matches, live, tournaments] = await Promise.all([
    getDayMatches({ sport, date, show, country }),
    getLiveMatches(sport),
    sport === "football" ? getTournaments(sport) : [],
  ]);
  const leagues = new Set(tournaments.filter((t) => t.type === "league").map((t) => t.public_id));
  const shown = show === "live" ? matches.filter(isLive) : matches;
  const groups = groupByTournament(shown).sort(byImportance).slice(0, MAX_GROUPS);
  const more = shown.length - groups.reduce((n, g) => n + Math.min(g.matches.length, MAX_MATCHES), 0);

  return (
    <section aria-labelledby="home-matches" className="min-w-0 rounded-2xl border border-sc-line bg-sc-surface p-3 sm:p-5">
      {live.length > 0 && <AutoRefresh seconds={30} />}
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 id="home-matches" className="text-2xl font-extrabold tracking-tight sm:text-[32px] sm:leading-10">
          Explore <span className="text-sc-accent">Matches</span>
        </h2>
        <Link href={viewAll} className="flex min-h-11 shrink-0 items-center text-sm font-semibold text-sc-accent hover:underline">
          View all
        </Link>
      </div>

      <nav aria-label="Sport" className="no-scrollbar mt-2 flex gap-1 overflow-x-auto rounded-xl bg-sc-bg p-1">
        {SPORTS.map(([k, name]) => (
          <Link
            key={k}
            href={href({ sport: k })}
            scroll={false}
            aria-current={k === sport ? "true" : undefined}
            className={`flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold sm:px-5 ${
              k === sport ? "bg-sc-accent text-sc-bg" : "text-white hover:bg-sc-raised"
            }`}
          >
            <SportIcon sport={k} size={20} />
            {name}
          </Link>
        ))}
      </nav>

      <div className="my-3 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Filter matches" className="flex flex-wrap gap-1.5">
          {SHOW.map(([k, name]) =>
            k === "national" ? (
              <NationalFilter
                key={k}
                countries={COUNTRIES}
                active={show === "national"}
                country={country}
                template={href({ show: "national", country: "{country}" })}
                clearHref={href({ show: "all" })}
              />
            ) : (
              <Pill key={k} href={href({ show: k })} on={show === k}>
                {k === "live" && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-sc-live" />}
                {name}
              </Pill>
            ),
          )}
        </div>
        <HomeDate date={date} today={today} template={href({ date: "{date}" })} />
      </div>

      <div className="flex flex-col gap-3">
        {show === "nearby" ? (
          <Card>
            <NearbyMatches sport={sport} date={date} gender="all" />
          </Card>
        ) : groups.length === 0 ? (
          <Card>
            <p className="px-5 py-12 text-center text-sm font-semibold">
              {show === "live"
                ? `No ${sport} matches are live right now.`
                : `No ${sport} matches${show === "national" ? ` in ${country}` : ""} on this day.`}
            </p>
          </Card>
        ) : (
          groups.map((g) => (
            <Card key={g.tournament?.public_id ?? "other"}>
              <TournamentHeader tournament={g.tournament} sport={sport} standings={leagues.has(g.tournament?.public_id)} />
              {pickMatches(g.matches).map((m) => (
                <MatchRow key={m.public_id} m={m} sport={sport} />
              ))}
            </Card>
          ))
        )}
        {show !== "nearby" && more > 0 && (
          <Link href={viewAll} className="flex min-h-11 items-center justify-center rounded-xl bg-sc-raised text-sm font-semibold hover:bg-sc-line">
            {more} more {more === 1 ? "match" : "matches"} on Explore
          </Link>
        )}
      </div>
    </section>
  );
}

// Live matches first, so a cut list never hides one behind finished games.
const pickMatches = (list) => [...list].sort((a, b) => Number(isLive(b)) - Number(isLive(a))).slice(0, MAX_MATCHES);

function Card({ children }) {
  return <div className="overflow-hidden rounded-xl border border-sc-line">{children}</div>;
}
