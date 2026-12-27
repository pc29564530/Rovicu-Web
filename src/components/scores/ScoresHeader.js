import Link from "next/link";
import Logo from "../Logo";
import GetApp from "./GetApp";
import HeaderNav from "./HeaderNav";

// The top bar: the logo, the Home and Explore tabs, and the app download on
// the right. On the Explore pages, sports sit in the bar below it.
export default function ScoresHeader() {
  return (
    <header className="border-b border-sc-line bg-sc-surface">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-2 px-4 sm:px-5">
        <Link href="/" aria-label="Rovicu home" className="flex min-h-11 items-center gap-2">
          <Logo size={26} />
          <span className="text-base font-extrabold uppercase tracking-[0.08em] text-white sm:text-lg sm:tracking-[0.12em]">ROVICU</span>
        </Link>
        <HeaderNav />
        <GetApp compact />
      </div>
    </header>
  );
}
