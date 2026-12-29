/* eslint-disable @next/next/no-img-element -- remote player photo from the data provider */
import { notFound } from "next/navigation";
import { getPlayer } from "@/lib/football";
import { Panel } from "@/components/scores/Tabs";

// export async function generateMetadata({ params }) {
//   const { id } = await params;
//   const p = await getPlayer(id, "cricket");
//   return { title: p ? `${p.name} — Rovicu` : "Player — Rovicu" };
// }

// Formats in display order; any other format the provider sends follows them.
const FORMATS = { test: "Test", odi: "ODI", t20i: "T20I", t20: "T20", ipl: "IPL", all: "All" };

// The career columns per group, as [stat key, label]. Keys are the provider's
// stat names, lowercased.
const COLUMNS = {
  batting: [
    ["m", "M"],
    ["inn", "Inn"],
    ["no", "NO"],
    ["runs", "Runs"],
    ["hs", "HS"],
    ["avg", "Avg"],
    ["bf", "BF"],
    ["sr", "SR"],
    ["100s", "100s"],
    ["50s", "50s"],
    ["4s", "4s"],
    ["6s", "6s"],
  ],
  bowling: [
    ["m", "M"],
    ["inn", "Inn"],
    ["b", "Balls"],
    ["runs", "Runs"],
    ["wkts", "Wkts"],
    ["bbi", "BBI"],
    ["avg", "Avg"],
    ["econ", "Econ"],
    ["sr", "SR"],
    ["5w", "5W"],
    ["10w", "10W"],
  ],
};

const title = (s) => s.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function formatOrder(a, b) {
  const keys = Object.keys(FORMATS);
  const ia = keys.indexOf(a);
  const ib = keys.indexOf(b);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
}

// CareerTable is one stat group (batting or bowling): a row per format and a
// column per stat. Stats outside the known columns are appended, and columns
// with no value in any format are dropped.
function CareerTable({ group, byFormat }) {
  const formats = Object.keys(byFormat).sort(formatOrder);
  const known = COLUMNS[group] ?? [];
  const extra = [...new Set(formats.flatMap((f) => Object.keys(byFormat[f])))]
    .filter((k) => !known.some(([key]) => key === k))
    .map((k) => [k, k.toUpperCase()]);
  const cols = [...known, ...extra].filter(([k]) => formats.some((f) => byFormat[f][k]));
  if (!cols.length) return null;
  const num = "px-2.5 py-2 text-right tabular-nums";

  return (
    <Panel title={title(group)}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr className="text-xs text-sc-muted">
              <th scope="col" className="px-4 py-2 text-left font-semibold">
                Format
              </th>
              {cols.map(([k, label]) => (
                <th key={k} scope="col" className={`${num} font-semibold last:pr-4`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {formats.map((f) => (
              <tr key={f} className="border-t border-sc-line">
                <th scope="row" className="px-4 py-2 text-left font-semibold">
                  {FORMATS[f] ?? f.toUpperCase()}
                </th>
                {cols.map(([k]) => (
                  <td key={k} className={`${num} last:pr-4 ${k === "runs" || k === "wkts" ? "font-semibold" : ""}`}>
                    {byFormat[f][k] || "–"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export default async function PlayerPage({ params }) {
  const { id } = await params;
  const p = await getPlayer(id, "cricket");
  if (!p) notFound();
  const attrs = p.attributes ?? {};
  const career = attrs.career_stats ?? {};
  const groups = ["batting", "bowling", ...Object.keys(career).filter((g) => g !== "batting" && g !== "bowling")].filter(
    (g) => career[g] && Object.keys(career[g]).length,
  );
  const facts = [
    ["Role", attrs.role && title(attrs.role)],
    ["Country", attrs.country],
    ["Date of birth", p.date_of_birth && new Date(p.date_of_birth).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })],
    ["Born in", attrs.place_of_birth],
    ["Batting style", attrs.batting_style],
    ["Bowling style", attrs.bowling_style],
  ].filter(([, v]) => v);
  const subtitle = [attrs.role && title(attrs.role), attrs.country].filter(Boolean).join(" · ");

  return (
    <div>
      <header className="border-b border-sc-line bg-gradient-to-b from-sc-raised to-sc-bg">
        <div className="mx-auto flex max-w-[1080px] items-center gap-4 px-4 py-6 sm:px-5">
          {p.photo_url ? (
            <img src={p.photo_url} alt="" width={88} height={88} className="h-[88px] w-[88px] rounded-full bg-sc-raised object-cover" />
          ) : (
            <span className="grid h-[88px] w-[88px] place-items-center rounded-full bg-sc-raised text-2xl font-bold">{p.name[0]}</span>
          )}
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{p.name}</h1>
            {subtitle && <p className="mt-1 text-sm text-sc-muted">{subtitle}</p>}
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1080px] flex-col gap-4 px-4 py-4 sm:px-5">
        <Panel title="Player info">
          {facts.length ? (
            <dl className="grid grid-cols-2 gap-4 px-4 pb-4 sm:grid-cols-3">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-sc-muted">{k}</dt>
                  <dd className="mt-0.5 font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="px-4 pb-5 text-sc-muted">More player details are coming soon.</p>
          )}
        </Panel>
        {groups.map((g) => (
          <CareerTable key={g} group={g} byFormat={career[g]} />
        ))}
      </div>
    </div>
  );
}
