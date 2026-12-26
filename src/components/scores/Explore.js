import Link from "next/link";
import { headers } from "next/headers";
import {
  SPORTS,
  genderOf,
  genderOfTournament,
  getLiveMatches,
  getMatchesByDay,
  getSeasonStates,
  getStandings,
  getTournaments,
  groupByTournament,
  isLive,
  isNational,
  nationOf,
  todayISO,
} from "@/lib/football";
import MatchRow, { TournamentHeader } from "./MatchRow";
import NearbyMatches from "./NearbyMatches";
import NearbyCompetitions from "./NearbyCompetitions";
import Crest from "./Crest";
import Standings from "./Standings";
import AutoRefresh from "./AutoRefresh";
import DateStrip from "./DateStrip";
import NationalFilter from "./CountryPicker";
import { COUNTRIES, countryFromCode } from "@/lib/countries";
import SearchBox from "./SearchBox";
import { Panel } from "./Tabs";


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
const pinRank = (name) => {
  const i = PINNED.indexOf(name);
  return i === -1 ? PINNED.length : i;
};

const TABS = [
  ["matches", "Matches"],
  ["competitions", "Competitions"],
];
const SHOW = [
  ["all", "All"],
  ["live", "Live"],
  ["nearby", "Nearby"],
  ["national", "National"],
];
const GENDERS = [
  ["all", "All"],
  ["men", "Men"],
  ["women", "Women"],
];
const DEFAULTS = { tab: "matches", show: "all", gender: "all" };
const oneOf = (list, v) => (list.some(([k]) => k === v) ? v : list[0][0]);

const TYPE_LABEL = { league: "League", cup: "Cup", friendly: "Friendlies", international: "International" };

const pick = (x) => ({ start: x?.start ?? null, end: x?.end ?? null });
const SHORT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const fmtDay = (iso) => (iso ? SHORT.format(new Date(`${iso}T00:00:00Z`)) : null);

// inCountry is the National filter for competitions, as in the app: only
// national-scope competitions of that sport entity. International series
// and tournaments ("Afghanistan tour of India", World Cup) never are.
function inCountry(t, country) {
  if (!country) return true;
  return isNational(t) && nationOf(t)?.toLowerCase() === country.toLowerCase();
}

// The visitor's country, from Cloudflare's header, as the API names it.
async function visitorCountry() {
  return countryFromCode((await headers()).get("cf-ipcountry"));
}

// Explore is a sport's scores page: Matches and Competitions tabs, the day
// strip, the All / Live / Nearby / National and gender filters, the
// competitions list on the left and a table on the right.
export default async function Explore({ sport, searchParams }) {
  const sp = await searchParams;
  const today = todayISO();
  const state = {
    tab: oneOf(TABS, sp.tab),
    date: /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") ? sp.date : today,
    show: oneOf(SHOW, sp.show),
    gender: oneOf(GENDERS, sp.gender),
    comp: typeof sp.comp === "string" ? sp.comp : "",
    country: typeof sp.country === "string" ? sp.country : "",
  };
  const sportName = SPORTS.find(([k]) => k === sport)[1];

  // href is this page's URL with some of the state changed; defaults and the
  // current day are left out so the plain URL stays /football.
  const href = (over = {}) => {
    const s = { ...state, ...over };
    const p = new URLSearchParams();
    if (s.tab !== DEFAULTS.tab) p.set("tab", s.tab);
    if (s.date && s.date !== today) p.set("date", s.date);
    if (s.show !== DEFAULTS.show) p.set("show", s.show);
    if (s.show === "national" && s.country) p.set("country", s.country);
    if (s.gender !== DEFAULTS.gender) p.set("gender", s.gender);
    if (s.comp) p.set("comp", s.comp);
    const q = p.toString().replace("%7Bdate%7D", "{date}").replace("%7Bcountry%7D", "{country}");
    const base = sport === "football" ? "/" : `/${sport}`;
    return q ? `${base}?${q}` : base;
  };

  const tournaments = await getTournaments(sport);

  // National: the matches of one country, picked as in the app; the
  // visitor's country until they pick one.
  let country = "";
  if (state.show === "national") {
    country = state.country || (await visitorCountry()) || "India";
    state.country = country;
  }

  // National asks for scope=national, which keeps only that country's
  // domestic competitions as the app does. The filter below covers an API
  // without scope, whose country filter also lets in internationals played
  // by that country's team ("Sri Lanka tour of India").
  const dayMatches =
    state.show === "nearby"
      ? []
      : state.show === "national"
        ? (await getMatchesByDay(state.date, { sport, country, scope: "national" })).filter((m) => isNational(m.tournament))
        : await getMatchesByDay(state.date, { sport });
  const live = state.show === "nearby" ? [] : await getLiveMatches(sport);

  const genderOk = (m) => state.gender === "all" || genderOf(m) === state.gender;
  const inGender = dayMatches.filter(genderOk);
  const shown = inGender.filter(
    (m) => (state.show !== "live" || isLive(m)) && (!state.comp || m.tournament?.public_id === state.comp),
  );
  const liveCount = inGender.filter(isLive).length;
  const groups = groupByTournament(shown).sort((a, b) => {
    const la = a.matches.some(isLive), lb = b.matches.some(isLive);
    if (la !== lb) return la ? -1 : 1;
    return pinRank(a.tournament?.name) - pinRank(b.tournament?.name) || (a.tournament?.name ?? "").localeCompare(b.tournament?.name ?? "");
  });

  // Competitions of this sport and gender, with the day's match count.
  const counts = new Map();
  for (const m of inGender) counts.set(m.tournament?.public_id, (counts.get(m.tournament?.public_id) ?? 0) + 1);
  const comps = tournaments
    .filter((t) => state.gender === "all" || genderOfTournament(t) === state.gender)
    .map((t) => ({ ...t, n: counts.get(t.public_id) ?? 0 }))
    .sort((a, b) => Number(b.n > 0) - Number(a.n > 0) || pinRank(a.name) - pinRank(b.name) || a.name.localeCompare(b.name));
  const selected = comps.find((t) => t.public_id === state.comp) ?? tournaments.find((t) => t.public_id === state.comp);

  // The right panel's table: football only, as the other sports' standings
  // are not in the public API yet.
  const featured =
    sport === "football"
      ? (selected ?? comps.find((t) => t.type === "league" && t.n > 0) ?? comps.find((t) => t.type === "league"))
      : null;
  const table = featured ? await getStandings(featured.public_id, sport) : [];

  // Competitions tab: the same All / Live / Nearby / National filter as
  // Matches. Live is a competition in progress (its current season is
  // ongoing, or a match is being played now). Nearby is listed in the
  // browser, from the visitor's location.
  const onCompTab = state.tab === "competitions";
  const inPlace = state.show === "national" ? comps.filter((t) => inCountry(t, country)) : comps;
  const seasons = onCompTab && state.show !== "nearby" ? await getSeasonStates(inPlace, sport) : new Map();
  const liveNow = new Set(live.map((m) => m.tournament?.public_id));
  const statusOf = (t) => (liveNow.has(t.public_id) ? "live" : (seasons.get(t.public_id)?.status ?? null));
  const liveComps = comps.filter((t) => statusOf(t) === "live").length;
  const compList = inPlace
    .filter((t) => state.show !== "live" || statusOf(t) === "live")
    .map((t) => ({ ...t, status: statusOf(t), live: liveNow.has(t.public_id), ...pick(seasons.get(t.public_id)) }))
    .sort((a, b) => Number(b.live) - Number(a.live));

  const emptyText =
    state.show === "live"
      ? state.date === today
        ? `No ${sport} matches are live right now.`
        : "Live shows matches being played now. Go to today to see them."
      : state.show === "national"
        ? `No ${sport} matches in ${country || "this country"} on this day.`
        : `No ${sport} matches on this day.`;

  return (
    <div className="mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)] items-start gap-4 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[232px_minmax(0,1fr)_320px]">
      {live.length > 0 && <AutoRefresh seconds={30} />}
      <h1 className="sr-only">{sportName} live scores, fixtures and results</h1>

      <nav aria-label="Competitions" className="hidden flex-col gap-0.5 rounded-xl border border-sc-line bg-sc-surface px-2 py-3 lg:flex">
        <h2 className="px-2 pb-2 text-[13px] font-bold">Competitions</h2>
        <SideLink href={href({ comp: "", tab: "matches" })} on={!state.comp} name="All competitions" n={inGender.length} />
        {comps.slice(0, 30).map((t) => (
          <SideLink
            key={t.public_id}
            href={`/${sport}/league/${t.public_id}`}
            on={state.comp === t.public_id}
            name={t.name}
            logo={t.logo_url}
            n={t.n}
          />
        ))}
      </nav>

      <main className="min-w-0 overflow-hidden rounded-xl border border-sc-line bg-sc-surface">
        <div className="flex flex-wrap items-center gap-x-3 border-b border-sc-line px-1.5">
          <nav aria-label="Show" className="flex">
            {TABS.map(([k, name]) => (
              <Link
                key={k}
                href={href({ tab: k })}
                scroll={false}
                aria-current={state.tab === k ? "page" : undefined}
                className={`flex min-h-11 items-center border-b-2 px-3.5 text-sm font-semibold ${
                  state.tab === k ? "border-sc-accent text-white" : "border-transparent text-sc-muted hover:text-white"
                }`}
              >
                {name}
              </Link>
            ))}
          </nav>
          <div className="order-last mb-2 w-full px-1.5 sm:order-none sm:mb-0 sm:ml-auto sm:w-[300px] sm:px-0 sm:py-1.5 sm:pr-1.5">
            <SearchBox key={sport} sport={sport} />
          </div>
        </div>

        {state.tab === "matches" && (
          <>
            <DateStrip date={state.date} today={today} template={href({ date: "{date}" })} />

            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
              <div role="group" aria-label="Filter matches" className="flex flex-wrap gap-1.5">
                {SHOW.map(([k, name]) =>
                  k === "national" ? (
                    <NationalFilter
                      key={k}
                      countries={COUNTRIES}
                      active={state.show === "national"}
                      country={country}
                      template={href({ show: "national", country: "{country}" })}
                      clearHref={href({ show: "all", country: "" })}
                    />
                  ) : (
                    <Pill key={k} href={href({ show: k })} on={state.show === k}>
                      {k === "nearby" && <PinIcon />}
                      {name}
                      {k === "live" && liveCount > 0 && <span className={state.show === k ? "" : "text-sc-live"}>{liveCount}</span>}
                    </Pill>
                  ),
                )}
              </div>
              <GenderSwitch state={state} href={href} />
            </div>

            {selected && (
              <div className="flex flex-wrap items-center gap-2 px-3 pb-2.5">
                {selected && (
                  <Link
                    href={href({ comp: "" })}
                    scroll={false}
                    className="flex min-h-[30px] items-center gap-2 rounded-full bg-sc-raised pl-2 pr-3 text-[13px] font-semibold hover:bg-sc-line"
                    aria-label={`Showing ${selected.name} only. Show all competitions`}
                  >
                    <Crest src={selected.logo_url} name={selected.name} size={16} />
                    {selected.name}
                    <span aria-hidden="true" className="text-sc-muted">✕</span>
                  </Link>
                )}
              </div>
            )}

            {state.show === "nearby" ? (
              <NearbyMatches sport={sport} date={state.date} gender={state.gender} />
            ) : groups.length === 0 ? (
              <div className="flex flex-col items-center gap-3 border-t border-sc-line px-5 py-12 text-center">
                <strong className="text-sm font-semibold">{emptyText}</strong>
                <Link
                  href={state.show === "live" && state.date !== today ? href({ date: today }) : href({ show: "all", comp: "", gender: "all", date: today })}
                  scroll={false}
                  className="flex min-h-9 items-center rounded-lg bg-sc-raised px-3.5 text-[13px] font-semibold hover:bg-sc-line"
                >
                  {state.show === "live" && state.date !== today ? "Go to today" : "Show all of today’s matches"}
                </Link>
              </div>
            ) : (
              groups.map((g) => (
                <section key={g.tournament?.public_id ?? "other"}>
                  <TournamentHeader tournament={g.tournament} extra={sport === "football" ? g.matches[0]?.round : null} sport={sport} />
                  {g.matches.map((m) => (
                    <MatchRow key={m.public_id} m={m} sport={sport} />
                  ))}
                </section>
              ))
            )}
          </>
        )}

        {state.tab === "competitions" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
              <div role="group" aria-label="Filter competitions" className="flex flex-wrap gap-1.5">
                {SHOW.map(([k, name]) =>
                  k === "national" ? (
                    <NationalFilter
                      key={k}
                      countries={COUNTRIES}
                      active={state.show === "national"}
                      country={country}
                      template={href({ show: "national", country: "{country}" })}
                      clearHref={href({ show: "all", country: "" })}
                    />
                  ) : (
                    <Pill key={k} href={href({ show: k })} on={state.show === k}>
                      {k === "nearby" && <PinIcon />}
                      {name}
                      {k === "live" && liveComps > 0 && <span className={state.show === k ? "" : "text-sc-live"}>{liveComps}</span>}
                    </Pill>
                  ),
                )}
              </div>
              <GenderSwitch state={state} href={href} />
            </div>
            {state.show === "nearby" ? (
              <NearbyCompetitions sport={sport} gender={state.gender} />
            ) : compList.length === 0 ? (
              <div className="flex flex-col items-center gap-3 border-t border-sc-line px-5 py-12 text-center">
                <strong className="text-sm font-semibold">
                  {`No ${state.show === "live" ? "live " : ""}${sport} competitions${state.show === "national" ? ` in ${country}` : ""}.`}
                </strong>
                {(state.show !== "all" || state.gender !== "all") && (
                  <Link
                    href={href({ show: "all", country: "", gender: "all" })}
                    scroll={false}
                    className="flex min-h-9 items-center rounded-lg bg-sc-raised px-3.5 text-[13px] font-semibold hover:bg-sc-line"
                  >
                    Show all competitions
                  </Link>
                )}
              </div>
            ) : (
              <ul>
                {compList.map((t) => (
                  <li key={t.public_id}>
                    <Link
                      href={`/${sport}/league/${t.public_id}`}
                      className="group flex min-h-[60px] items-center gap-3 border-t border-sc-line px-3 py-2 hover:bg-sc-raised"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white p-1">
                        <Crest src={t.logo_url} name={t.name} size={24} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-sm font-semibold">{t.name}</h2>
                        <p className="truncate text-xs text-sc-muted">
                          {[t.country || "International", TYPE_LABEL[t.type], genderOfTournament(t) === "women" ? "Women" : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <CompStatus t={t} />
                      <span
                        aria-hidden="true"
                        className="hidden min-h-8 w-[70px] shrink-0 items-center justify-center rounded-lg bg-sc-raised text-[13px] font-semibold group-hover:bg-sc-line sm:flex"
                      >
                        Open
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>

      <aside className="flex min-w-0 flex-col gap-4">
        {featured && table.length > 0 && (
          <Panel
            title={featured.name}
            action={
              <Link href={`/${sport}/league/${featured.public_id}?tab=table`} className="text-xs font-semibold text-sc-accent hover:underline">
                Full table
              </Link>
            }
          >
            <Standings rows={table.slice(0, 10)} compact />
          </Panel>
        )}
        {sport !== "football" && live.length > 0 && (
          <Panel title="Live now">
            {live.slice(0, 6).map((m) => (
              <MatchRow key={m.public_id} m={m} sport={sport} />
            ))}
          </Panel>
        )}
      </aside>
    </div>
  );
}

function SideLink({ href, on, name, logo, n }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={on ? "true" : undefined}
      className={`flex min-h-9 items-center gap-2 rounded-md px-2 text-[13px] font-medium hover:bg-sc-raised ${on ? "bg-sc-raised" : ""}`}
    >
      {logo !== undefined ? (
        <Crest src={logo} name={name} size={20} />
      ) : (
        <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-sc-raised text-sc-muted">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.5 5 4 5M17 6h3.5c0 3-1.5 5-4 5M12 15v4M8 20.5h8" />
          </svg>
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{name}</span>
      {n > 0 && <span className="text-xs text-sc-muted">{n}</span>}
    </Link>
  );
}

export function Pill({ href, on, children }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={on ? "true" : undefined}
      className={`flex min-h-[30px] items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold ${
        on ? "bg-white text-sc-bg" : "bg-sc-raised text-white hover:bg-sc-line"
      }`}
    >
      {children}
    </Link>
  );
}

function GenderSwitch({ state, href }) {
  return (
    <div role="group" aria-label="Gender" className="flex rounded-full bg-sc-raised p-0.5">
      {GENDERS.map(([k, name]) => (
        <Link
          key={k}
          href={href({ gender: k })}
          scroll={false}
          aria-current={state.gender === k ? "true" : undefined}
          className={`flex min-h-[26px] items-center rounded-full px-3 text-xs font-semibold ${
            state.gender === k ? "bg-sc-accent text-white" : "text-sc-muted hover:text-white"
          }`}
        >
          {name}
        </Link>
      ))}
    </div>
  );
}

// CompStatus is a competition row's state: live now, running, starting on a
// date, or ended on a date.
function CompStatus({ t }) {
  const text = t.live
    ? "Live now"
    : t.status === "live"
      ? t.end ? `Until ${fmtDay(t.end)}` : "In progress"
      : t.status === "upcoming"
        ? t.start ? `Starts ${fmtDay(t.start)}` : "Upcoming"
        : t.status === "finished"
          ? t.end ? `Ended ${fmtDay(t.end)}` : "Finished"
          : null;
  if (!text) return null;
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-xs ${t.live ? "font-semibold text-sc-live" : "text-sc-muted"}`}>
      {(t.live || t.status === "live") && <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full bg-sc-live ${t.live ? "live-dot" : ""}`} />}
      {text}
    </span>
  );
}

function PinIcon() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11l18-8-8 18-2-8z" />
    </svg>
  );
}
