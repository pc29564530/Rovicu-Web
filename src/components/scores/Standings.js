import Link from "next/link";
import Crest from "./Crest";

const FORM_STYLE = {
  W: "bg-sc-win text-sc-bg",
  D: "bg-sc-draw text-sc-bg",
  L: "bg-sc-loss text-sc-bg",
};

function Form({ form }) {
  if (!form) return null;
  return (
    <span className="flex justify-end gap-1">
      {form
        .slice(-5)
        .split("")
        .map((r, i) => (
          <span
            key={i}
            title={{ W: "Win", D: "Draw", L: "Loss" }[r] ?? r}
            className={`grid h-5 w-5 place-items-center rounded text-[10px] font-bold ${FORM_STYLE[r] ?? "bg-sc-raised"}`}
          >
            {r}
          </span>
        ))}
    </span>
  );
}

// Standings is a league table. `compact` keeps it to P, GD and Pts for the
// side panel; `highlight` marks team ids (the two sides of a match).
export default function Standings({ rows, compact = false, highlight = [] }) {
  if (!rows?.length) {
    return <p className="px-4 py-6 text-center text-sc-muted">No table for this competition yet.</p>;
  }
  const groups = new Map();
  for (const r of rows) {
    const g = r.group_name ?? "";
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(r);
  }
  const many = groups.size > 1;
  const th = "px-1.5 py-2 text-right font-medium";
  return (
    <div className="overflow-x-auto">
      {[...groups.entries()].map(([name, list]) => (
        <table key={name} className="w-full min-w-0 border-collapse text-[13px] tabular-nums">
          {many && <caption className="bg-sc-raised px-3 py-2 text-left text-xs font-bold">{name}</caption>}
          <thead className="text-xs text-sc-muted">
            <tr className="border-b border-sc-line">
              <th className="w-8 py-2 pl-3 text-left font-medium">#</th>
              <th className="py-2 text-left font-medium">Team</th>
              <th className={th}>P</th>
              {!compact && (
                <>
                  <th className={th}>W</th>
                  <th className={th}>D</th>
                  <th className={th}>L</th>
                  <th className={`${th} hidden sm:table-cell`}>+/-</th>
                </>
              )}
              <th className={th}>GD</th>
              <th className="py-2 pl-1.5 pr-3 text-right font-semibold text-white">Pts</th>
              {!compact && <th className="hidden py-2 pr-3 text-right font-medium md:table-cell">Form</th>}
            </tr>
          </thead>
          <tbody>
            {list.map((r) => {
              const on = highlight.includes(r.team?.public_id);
              return (
                <tr key={r.team?.public_id ?? r.position} className={`border-b border-sc-line last:border-0 ${on ? "bg-sc-raised" : ""}`}>
                  <td className="py-2 pl-3 text-sc-muted">{r.position}</td>
                  <td className="max-w-0 py-2 pr-2">
                    <Link href={`/football/team/${r.team?.public_id}`} className="flex min-w-0 items-center gap-2 hover:underline">
                      <Crest src={r.team?.logo_url} name={r.team?.name} size={18} />
                      <span className={`truncate ${on ? "font-bold" : "font-medium"}`}>
                        {compact ? r.team?.short_name || r.team?.name : r.team?.name}
                      </span>
                    </Link>
                  </td>
                  <td className="px-1.5 py-2 text-right text-sc-muted">{r.played}</td>
                  {!compact && (
                    <>
                      <td className="px-1.5 py-2 text-right text-sc-muted">{r.won}</td>
                      <td className="px-1.5 py-2 text-right text-sc-muted">{r.drawn}</td>
                      <td className="px-1.5 py-2 text-right text-sc-muted">{r.lost}</td>
                      <td className="hidden px-1.5 py-2 text-right text-sc-muted sm:table-cell">
                        {r.goals_for}-{r.goals_against}
                      </td>
                    </>
                  )}
                  <td className="px-1.5 py-2 text-right text-sc-muted">
                    {r.goal_difference > 0 ? `+${r.goal_difference}` : r.goal_difference}
                  </td>
                  <td className="py-2 pl-1.5 pr-3 text-right font-bold">{r.points}</td>
                  {!compact && (
                    <td className="hidden py-2 pr-3 md:table-cell">
                      <Form form={r.form} />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      ))}
    </div>
  );
}
