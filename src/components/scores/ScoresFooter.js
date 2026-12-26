import Link from "next/link";
import GetApp from "./GetApp";

// The footer of every page: the company links, which the app stores need.
export default function ScoresFooter() {
  return (
    <footer className="border-t border-sc-line">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-start justify-between gap-8 px-5 py-8 text-[13px]">
        <div>
          <Link href="/" aria-label="Rovicu home" className="text-lg font-extrabold uppercase tracking-[0.12em] text-white">
            ROVICU
          </Link>
          <p className="mt-2 text-sc-muted">Live scores, tournaments and community.</p>
          <div className="mt-4">
            <GetApp />
          </div>
        </div>
        <nav aria-labelledby="footer-company">
          <h2 id="footer-company" className="text-sm font-semibold text-white">Company</h2>
          <ul className="mt-3 space-y-2 text-sc-muted">
            <li><a href="mailto:contact@rovicu.com" className="hover:text-white">Contact</a></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
            <li><Link href="/delete-account" className="hover:text-white">Delete Account</Link></li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-sc-line py-5 text-center text-xs text-sc-muted">© {new Date().getFullYear()} Rovicu. All rights reserved.</p>
    </footer>
  );
}
