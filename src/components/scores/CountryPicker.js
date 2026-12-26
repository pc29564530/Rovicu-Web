"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// NationalFilter is the National button of the app's matches filter: it opens
// the Select Country picker, then shows the chosen country with a button to
// clear it. template is the page URL with "{country}" where the name goes.
export default function NationalFilter({ countries, active, country, template, clearHref }) {
  const router = useRouter();
  const dialog = useRef(null);
  const input = useRef(null);
  const [q, setQ] = useState("");
  const picked = active ? countries.find((c) => c.name === country) : null;

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return term ? countries.filter((c) => c.name.toLowerCase().includes(term)) : countries;
  }, [countries, q]);

  const open = () => {
    setQ("");
    dialog.current?.showModal();
    input.current?.focus();
  };
  const close = () => dialog.current?.close();
  const choose = (c) => {
    close();
    router.push(template.replace("{country}", encodeURIComponent(c.name)), { scroll: false });
  };

  return (
    <>
      <span
        className={`flex min-h-[30px] items-center overflow-hidden rounded-full text-[13px] font-semibold ${
          active ? "bg-white text-sc-bg" : "bg-sc-raised text-white"
        }`}
      >
        <button
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          aria-label={active && country ? `National: ${country}. Change country` : "National: choose a country"}
          className={`flex min-h-[30px] items-center gap-1.5 pl-3 ${active ? "pr-1.5" : "pr-3 hover:bg-sc-line"}`}
        >
          {picked?.flag ? <span aria-hidden="true">{picked.flag}</span> : <FlagIcon />}
          <span className="max-w-[140px] truncate">{active && country ? country : "National"}</span>
        </button>
        {active && (
          <Link
            href={clearHref}
            scroll={false}
            aria-label="Clear the country"
            className="grid min-h-[30px] place-items-center pl-1 pr-2.5 text-sc-bg/60 hover:text-sc-bg"
          >
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </Link>
        )}
      </span>

      <dialog
        ref={dialog}
        aria-labelledby="country-title"
        onClick={(e) => e.target === dialog.current && close()}
        className="m-auto h-[min(640px,90dvh)] w-[min(440px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-sc-line bg-sc-bg p-0 text-white backdrop:bg-black/60"
      >
        <div className="flex h-full flex-col">
          <div className="px-5 pb-3 pt-5">
            <h2 id="country-title" className="text-[22px] font-bold">
              Select Country
            </h2>
            <label htmlFor="country-search" className="sr-only">
              Search country
            </label>
            <input
              ref={input}
              id="country-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && list[0] && choose(list[0])}
              placeholder="Search country..."
              autoComplete="off"
              className="mt-3.5 h-11 w-full rounded-[14px] border border-sc-line bg-sc-surface px-3 text-sm text-white placeholder:text-sc-muted focus:border-sc-accent focus:outline-none"
            />
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {list.map((c) => (
              <li key={c.code + c.name}>
                <button
                  type="button"
                  onClick={() => choose(c)}
                  aria-current={c.name === country && active ? "true" : undefined}
                  className={`flex min-h-[52px] w-full items-center gap-4 border-b border-sc-line px-4 text-left text-[15px] hover:bg-sc-surface ${
                    c.name === country && active ? "bg-sc-surface font-semibold" : ""
                  }`}
                >
                  {c.flag ? (
                    <span aria-hidden="true" className="w-7 text-center text-2xl leading-none">
                      {c.flag}
                    </span>
                  ) : (
                    <span aria-hidden="true" className="w-7 text-center text-[13px] text-sc-muted">
                      {c.code}
                    </span>
                  )}
                  {c.name}
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="px-5 py-8 text-center text-sc-muted">No country matches “{q.trim()}”.</li>}
          </ul>
          <div className="p-5">
            <button
              type="button"
              onClick={close}
              className="min-h-12 w-full rounded-[14px] bg-sc-surface text-sm font-semibold hover:bg-sc-raised"
            >
              Close
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

function FlagIcon() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}
