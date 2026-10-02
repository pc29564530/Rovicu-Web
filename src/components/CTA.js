export default function CTA() {
  return (
    <section id="download" className="relative overflow-hidden py-24">
      {/* Background Glow */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-500/15 to-indigo-500/15 blur-3xl"
        aria-hidden
      />

      <div className="relative mx-auto max-w-3xl px-6 text-center">
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
          Rovicu is Live on Google Play
        </h2>

        <p className="mt-4 text-lg text-slate-400">
          Rovicu is available now on Google Play. Download it today and be
          among the first to score matches, run tournaments and connect with
          your sports community.
        </p>

        <div className="mt-10 flex justify-center">
          <a
            href="https://play.google.com/store/apps/details?id=com.rovicu.app"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-6 py-3 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/20"
          >
            <AndroidIcon />
            Get it on Google Play
          </a>
        </div>
      </div>
    </section>
  );
}

function AndroidIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M17.6 9.48l1.43-2.48a.5.5 0 10-.87-.5l-1.46 2.53A7.3 7.3 0 0012 8c-1.67 0-3.2.39-4.7 1.03L5.84 6.5a.5.5 0 00-.87.5L6.4 9.48A5.5 5.5 0 003 14v5a1 1 0 001 1h1v2a1 1 0 102 0v-2h10v2a1 1 0 102 0v-2h1a1 1 0 001-1v-5a5.5 5.5 0 00-3.4-4.52zM8.5 12.5a.75.75 0 110-1.5.75.75 0 010 1.5zm7 0a.75.75 0 110-1.5.75.75 0 010 1.5z" />
    </svg>
  );
}
