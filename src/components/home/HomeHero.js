import Link from "next/link";
import { PLAY_URL, PlayIcon } from "../scores/GetApp";
import SportIcon from "../scores/SportIcon";

// HomeHero is the top of Home: the headline, the two main actions, and a
// drawing of the app on a floodlit ground.
export default function HomeHero() {
  return (
    <section className="relative overflow-hidden">
      <Ground />
      <div className="relative mx-auto grid max-w-[1280px] items-center gap-x-6 px-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_340px] lg:grid-cols-[minmax(0,1fr)_540px]">
        <div className="py-10 sm:py-14">
          <h1 className="text-[40px] font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[60px]">
            More than a game. <span className="block text-sc-accent">Your sports world.</span>
          </h1>
          <p className="mt-4 max-w-[34rem] text-base leading-7 text-sc-muted sm:text-lg sm:leading-8">
            Follow live scores, discover competitions and teams, organize tournaments, connect with players and build a local sports community.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={PLAY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[52px] items-center gap-2.5 rounded-full bg-sc-accent px-6 text-base font-bold text-sc-bg hover:opacity-90"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-sc-bg">
                <PlayIcon size={15} />
              </span>
              Get Rovicu App
            </a>
            <Link
              href="/explore"
              className="flex min-h-[52px] items-center rounded-full border-2 border-sc-accent px-6 text-base font-bold text-white hover:bg-sc-raised"
            >
              Explore Matches
            </Link>
          </div>
        </div>

        <div aria-hidden="true" className="relative mx-auto h-[300px] w-full max-w-[540px] md:h-[420px]">
          <Phone />
          <Badge className="right-0 top-14" title="Live Scores" text="Real-time updates" icon="M13 2L4 14h7l-1 8 9-12h-7z" />
          <Badge
            className="bottom-20 right-0"
            title="Tournaments"
            text="Organize & Participate"
            icon="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.5 5 4 5M17 6h3.5c0 3-1.5 5-4 5M12 15v4M8 20.5h8"
          />
        </div>
      </div>
    </section>
  );
}

// Ground is the backdrop: floodlight glow above, a lit pitch below.
function Ground() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0"
      style={{
        background: [
          "radial-gradient(420px 260px at 58% 12%, rgb(163 174 210 / 0.20), transparent 70%)",
          "radial-gradient(460px 300px at 96% 26%, rgb(163 174 210 / 0.18), transparent 70%)",
          "radial-gradient(760px 220px at 78% 104%, rgb(76 125 255 / 0.38), transparent 72%)",
        ].join(","),
      }}
    >
      <svg className="absolute bottom-0 right-0 hidden h-28 w-[62%] text-sc-accent md:block" viewBox="0 0 800 112" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5">
        <path d="M150 1H650M150 1L-60 112M650 1L860 112M400 1V112" />
        <ellipse cx="400" cy="52" rx="120" ry="24" />
      </svg>
      <svg className="absolute right-0 top-0 hidden h-40 w-32 text-sc-accent lg:block" viewBox="0 0 128 160" fill="currentColor" fillOpacity="0.55">
        <path d="M100 0h20L20 160H0zM128 24v32L64 160H44z" />
      </svg>
    </div>
  );
}

function Badge({ className, title, text, icon }) {
  return (
    <div className={`absolute hidden items-center gap-3 rounded-2xl border border-sc-line bg-sc-surface px-4 py-3 lg:flex ${className}`}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-sc-accent">
        <path d={icon} />
      </svg>
      <span>
        <span className="block text-[15px] font-bold">{title}</span>
        <span className="block text-xs text-sc-muted">{text}</span>
      </span>
    </div>
  );
}

// Phone is a drawing of the app. Its teams and score are made up, so they
// can't be read as a real result; it is hidden from screen readers.
function Phone() {
  return (
    <div className="absolute left-1/2 top-6 w-[270px] -translate-x-1/2 rotate-[9deg] rounded-[40px] border-[6px] border-sc-line bg-sc-bg p-4 pb-24 shadow-2xl shadow-black/60 lg:left-[42%]">
      <div className="mx-auto mb-4 h-5 w-24 rounded-full bg-black" />
      <p className="text-base font-extrabold tracking-[0.12em]">ROVICU</p>
      <div className="mt-3 flex gap-1.5 text-[11px] font-semibold">
        <span className="flex items-center gap-1 rounded-lg bg-sc-accent px-2 py-1.5 text-sc-bg"><SportIcon sport="football" size={13} />Football</span>
        <span className="flex items-center gap-1 rounded-lg bg-sc-raised px-2 py-1.5"><SportIcon sport="cricket" size={13} />Cricket</span>
        <span className="flex items-center gap-1 rounded-lg bg-sc-raised px-2 py-1.5"><SportIcon sport="badminton" size={13} />Badm.</span>
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-[13px] font-bold">
        <span className="h-2 w-2 rounded-full bg-sc-live" />
        Live Now
      </p>
      <div className="mt-2 flex items-center justify-between rounded-xl border border-sc-line bg-sc-surface px-4 py-3 text-center text-[11px] font-semibold">
        <Team code="HT" name="Home Town" />
        <span>
          <span className="block text-lg font-bold">2 - 1</span>
          <span className="rounded-full bg-sc-raised px-2 text-sc-live">72&apos;</span>
        </span>
        <Team code="RS" name="Riverside" />
      </div>
      <p className="mt-4 text-[13px] font-bold">Upcoming Tournaments</p>
      <Line title="Rovicu Premier League" text="Registration open" />
      <p className="mt-4 text-[13px] font-bold">Your Sports Community</p>
      <Line title="Great match today!" text="Same time next week?" />
    </div>
  );
}

function Team({ code, name }) {
  return (
    <span>
      <span className="mx-auto mb-1 grid h-9 w-9 place-items-center rounded-full bg-sc-raised text-xs font-bold">{code}</span>
      {name}
    </span>
  );
}

function Line({ title, text }) {
  return (
    <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-sc-line bg-sc-surface p-2.5">
      <span className="h-8 w-8 rounded-full bg-sc-accent/30" />
      <span className="text-[11px] leading-4">
        <span className="block font-bold">{title}</span>
        <span className="text-sc-muted">{text}</span>
      </span>
    </div>
  );
}
