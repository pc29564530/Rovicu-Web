import Link from "next/link";
import Crest from "./Crest";

const nrrText = (n) => (n == null ? "–" : `${n >= 0 ? "+" : ""}${n.toFixed(3)}`);

// CricketTable is a points table: position, team, played, won, lost, no
// result, net run rate and points. compact keeps P, W, L and points.
export default function CricketTable({ rows, compact = false }) {
  const num = "w-9 px-1 text-right tabular-nums";
  return (
    <div className="overflow-x-auto">
      <table className={`w-full text-[13px] ${compact ? "" : "min-w-[440px]"}`}>
        <thead>
          <tr className="text-xs text-sc-muted">
            <th scope="col" className="w-8 py-2 pl-4 text-left font-medium">#</th>
            <th scope="col" className="py-2 text-left font-medium">Team</th>
            <th scope="col" className={`${num} font-medium`}>P</th>
            <th scope="col" className={`${num} font-medium`}>W</th>
            <th scope="col" className={`${num} font-medium`}>L</th>
            {!compact && <th scope="col" className={`${num} font-medium`} title="No result, tie or draw">NR</th>}
            {!compact && <th scope="col" className="w-16 px-1 text-right font-medium" title="Net run rate">NRR</th>}
            <th scope="col" className={`${num} pr-4 font-medium`}>Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.team.public_id} className="border-t border-sc-line">
              <td className="py-2.5 pl-4 tabular-nums text-sc-muted">{i + 1}</td>
              <th scope="row" className="max-w-0 py-2.5 text-left font-semibold">
                <Link href={`/cricket/team/${r.team.public_id}`} className="flex min-w-0 items-center gap-2 hover:underline">
                  <Crest src={r.team.logo_url} name={r.team.name} size={18} />
                  <span className="truncate">{r.team.name}</span>
                </Link>
              </th>
              <td className={num}>{r.played}</td>
              <td className={num}>{r.won}</td>
              <td className={num}>{r.lost}</td>
              {!compact && <td className={num}>{r.nr}</td>}
              {!compact && <td className="w-16 px-1 text-right tabular-nums">{nrrText(r.nrr)}</td>}
              <td className={`${num} pr-4 font-bold`}>{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const FORM = {
  W: ["W", "bg-sc-win", "Won"],
  L: ["L", "bg-sc-loss", "Lost"],
  N: ["–", "bg-sc-draw", "No result"],
};

// TeamList is the competition's teams with their record and last results.
export function TeamList({ teams }) {
  return (
    <ul>
      {teams.map((t) => (
        <li key={t.team.public_id} className="flex min-h-[60px] items-center gap-3 border-t border-sc-line px-4 py-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-white p-1">
            <Crest src={t.team.logo_url} name={t.team.name} size={26} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold">
              <Link href={`/cricket/team/${t.team.public_id}`} className="hover:underline">{t.team.name}</Link>
            </h3>
            <p className="text-xs text-sc-muted">
              {t.played === 0
                ? "No results yet"
                : `Played ${t.played} · Won ${t.won} · Lost ${t.lost}${t.nr ? ` · No result ${t.nr}` : ""}`}
            </p>
          </div>
          {t.form.length > 0 && (
            <ol aria-label="Last results, oldest first" className="flex shrink-0 gap-1">
              {t.form.map((f, i) => (
                <li
                  key={i}
                  title={FORM[f][2]}
                  className={`grid h-5 w-5 place-items-center rounded text-[11px] font-bold text-white ${FORM[f][1]}`}
                >
                  <span aria-hidden="true">{FORM[f][0]}</span>
                  <span className="sr-only">{FORM[f][2]}</span>
                </li>
              ))}
            </ol>
          )}
        </li>
      ))}
    </ul>
  );
}
