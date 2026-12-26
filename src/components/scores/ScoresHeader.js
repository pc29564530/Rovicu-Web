import Link from "next/link";
import GetApp from "./GetApp";

// The top bar: ROVICU in white capitals, and the app download on the
// right. Sports sit in the bar below it.
export default function ScoresHeader() {
  return (
    <header className="bg-sc-surface">
      <div className="mx-auto flex min-h-14 max-w-[1280px] items-center justify-between gap-3 px-4 py-2 sm:px-5">
        <Link href="/" aria-label="Rovicu home" className="flex min-h-11 items-center">
          <span className="text-lg font-extrabold uppercase tracking-[0.12em] text-white">ROVICU</span>
        </Link>
        <GetApp compact />
      </div>
    </header>
  );
}
