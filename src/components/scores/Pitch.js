/* eslint-disable @next/next/no-img-element -- remote player photos from the data provider */
import Link from "next/link";
import Crest from "./Crest";

// rows turns a lineup's starters into pitch rows using formation_slot
// ("row:col", row 1 = goalkeeper). Starters without a slot are placed by
// position so the pitch still reads sensibly.
function rows(lineup) {
  const byRow = new Map();
  const fallback = { G: 1, D: 2, M: 3, F: 4 };
  for (const p of lineup.starters ?? []) {
    const [r, c] = (p.formation_slot ?? "").split(":").map(Number);
    const row = r || fallback[p.position] || 3;
    if (!byRow.has(row)) byRow.set(row, []);
    byRow.get(row).push({ ...p, col: c || 0 });
  }
  return [...byRow.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, list]) => list.sort((a, b) => a.col - b.col));
}

function Player({ p, color }) {
  return (
    <Link href={`/football/player/${p.player_public_id}`} className="flex w-[68px] min-w-0 flex-col items-center gap-1 text-center hover:underline sm:w-20">
      <span className="relative">
        {p.photo_url ? (
          <img src={p.photo_url} alt="" width={40} height={40} loading="lazy" className="h-10 w-10 rounded-full border-2 bg-sc-raised object-cover" style={{ borderColor: color }} />
        ) : (
          <span className="grid h-10 w-10 place-items-center rounded-full border-2 bg-sc-raised text-sm font-bold" style={{ borderColor: color }}>
            {p.shirt_number}
          </span>
        )}
        {p.is_captain && (
          <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-yellow-400 text-[9px] font-bold text-sc-bg" title="Captain">
            C
          </span>
        )}
      </span>
      <span className="w-full truncate text-[11px] font-semibold leading-tight text-white drop-shadow">
        <span className="text-white/70">{p.shirt_number} </span>
        {p.name.split(" ").slice(-1)[0]}
      </span>
    </Link>
  );
}

function Half({ lineup, color, flip }) {
  const list = rows(lineup);
  const ordered = flip ? [...list].reverse().map((r) => [...r].reverse()) : list;
  return (
    <div className="flex flex-1 flex-col justify-around gap-2 py-3">
      {ordered.map((r, i) => (
        <div key={i} className="flex justify-around px-1">
          {r.map((p) => (
            <Player key={p.player_public_id ?? p.name} p={p} color={color} />
          ))}
        </div>
      ))}
    </div>
  );
}

// Pitch draws both starting elevens on one vertical pitch: home at the top
// attacking down, away at the bottom attacking up.
export default function Pitch({ home, away }) {
  return (
    <div className="overflow-hidden rounded-xl border border-sc-line">
      <TeamBar lineup={home} />
      <div
        className="relative flex min-h-[720px] flex-col"
        style={{
          background:
            "repeating-linear-gradient(180deg, #1f6b43 0 60px, #1c623d 60px 120px)",
        }}
      >
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 150" preserveAspectRatio="none">
          <g fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.4" vectorEffect="non-scaling-stroke">
            <rect x="3" y="2" width="94" height="146" />
            <line x1="3" y1="75" x2="97" y2="75" />
            <ellipse cx="50" cy="75" rx="12" ry="8" />
            <rect x="25" y="2" width="50" height="20" />
            <rect x="38" y="2" width="24" height="7" />
            <rect x="25" y="128" width="50" height="20" />
            <rect x="38" y="141" width="24" height="7" />
          </g>
        </svg>
        <Half lineup={home} color="#4c7dff" />
        <Half lineup={away} color="#ffffff" flip />
      </div>
      <TeamBar lineup={away} />
    </div>
  );
}

function TeamBar({ lineup }) {
  return (
    <div className="flex items-center justify-between gap-2 bg-sc-surface px-4 py-2.5 text-[13px]">
      <span className="flex min-w-0 items-center gap-2 font-bold">
        <Crest src={lineup.team?.logo_url} name={lineup.team?.name} size={20} />
        <span className="truncate">{lineup.team?.name}</span>
      </span>
      {lineup.formation && <span className="font-semibold text-sc-muted">{lineup.formation}</span>}
    </div>
  );
}
