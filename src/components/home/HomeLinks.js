import Link from "next/link";
import { PLAY_URL } from "../scores/GetApp";
import { Chevron } from "../scores/MatchRow";

const TROPHY = "M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.5 5 4 5M17 6h3.5c0 3-1.5 5-4 5M12 15v4M8 20.5h8";
const PEOPLE = "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.2.8 3.5 2.9 3.5 5.5";
const SEARCH = "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L21 21";
const BALL = "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8l4 3-1.5 4.5h-5L8 11z";

function Icon({ d, size }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-sc-accent">
      <path d={d} />
    </svg>
  );
}

// Organizing and community live in the app, so those cards open Google Play.
const FEATURES = [
  { title: "Discover Sports", text: "Explore live matches, tournaments, teams and players.", icon: SEARCH, href: "/explore" },
  { title: "Organize Your Game", text: "Create tournaments, manage teams and score matches in the app.", icon: TROPHY },
  { title: "Connect With Your Community", text: "Join discussions, share updates and chat with players in the app.", icon: PEOPLE },
];

export function Features() {
  const cls = "flex h-full items-center gap-5 rounded-2xl border border-sc-line bg-sc-surface px-5 py-5 hover:bg-sc-raised";
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {FEATURES.map((f) => {
        const body = (
          <>
            <Icon d={f.icon} size={38} />
            <span>
              <span className="block text-base font-bold leading-6">{f.title}</span>
              <span className="mt-1 block text-sm leading-5 text-sc-muted">{f.text}</span>
            </span>
          </>
        );
        return (
          <li key={f.title}>
            {f.href ? (
              <Link href={f.href} className={cls}>{body}</Link>
            ) : (
              <a href={PLAY_URL} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const LINKS = [
  ["Matches", "/explore", BALL],
  ["Competitions", "/explore?tab=competitions", TROPHY],
  ["Teams", "/search", PEOPLE],
  ["Tournaments near you", "/explore?tab=competitions&show=nearby", SEARCH],
];

export function ExploreLinks() {
  return (
    <nav aria-labelledby="explore-rovicu" className="rounded-2xl border border-sc-line bg-sc-surface p-5">
      <h2 id="explore-rovicu" className="border-b border-sc-line pb-3 text-lg font-bold">Explore Rovicu</h2>
      <ul className="mt-2">
        {LINKS.map(([name, href, icon]) => (
          <li key={name}>
            <Link href={href} className="-mx-2 flex min-h-11 items-center gap-4 rounded-lg px-2 text-sm font-medium hover:bg-sc-raised">
              <Icon d={icon} size={20} />
              <span className="flex-1">{name}</span>
              <Chevron />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function AppCard() {
  return (
    <section className="rounded-2xl border border-sc-accent bg-sc-raised p-5">
      <h2 className="text-lg font-bold">Get More Out of Rovicu</h2>
      <p className="mt-1 text-sm text-sc-muted">Play. Organize. Connect.</p>
      <a
        href={PLAY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 flex min-h-11 items-center justify-center rounded-full bg-sc-accent px-5 text-sm font-bold text-sc-bg hover:opacity-90"
      >
        Download App
      </a>
    </section>
  );
}
