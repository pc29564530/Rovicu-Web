import { isSport, todayISO } from "@/lib/football";
import { apiOrigin, nearbyMatches, readQuery } from "@/lib/nearby";

// GET /api/nearby-competitions?sport=&lat=&lng=&radius=
// The competitions with a local match near the visitor from three days ago
// to three days ahead, each with its nearest venue, the days it plays in
// that week and whether a match is live. The backend lists nearby matches
// by day only, so the week is read a day at a time.

const DAYS = [-3, -2, -1, 0, 1, 2, 3];

const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export async function GET(request) {
  const q = readQuery(new URL(request.url).searchParams, isSport);
  if (q.error) return Response.json({ error: q.error }, { status: 400 });
  const origin = apiOrigin();
  if (!origin) return Response.json({ error: "not configured" }, { status: 503 });

  const today = todayISO();
  let days;
  try {
    days = await Promise.all(DAYS.map((n) => nearbyMatches(origin, { ...q, date: addDays(today, n) })));
  } catch {
    return Response.json({ error: "nearby competitions are unavailable" }, { status: 502 });
  }
  if (days.some((d) => !d.available)) return Response.json({ available: false, competitions: [] });

  const byId = new Map();
  for (const m of days.flatMap((d) => d.matches)) {
    const t = m.tournament;
    if (!t?.public_id) continue;
    if (!byId.has(t.public_id)) byId.set(t.public_id, { ...t, source: m.source, matches: [] });
    byId.get(t.public_id).matches.push(m);
  }
  const competitions = [...byId.values()].map(({ matches, ...t }) => {
    const starts = matches.map((m) => m.start_time).filter(Boolean).sort();
    return {
      ...t,
      first: starts[0] ?? null,
      last: starts.at(-1) ?? null,
      count: matches.length,
      live: matches.some((m) => m.status === "live" || m.status === "halftime"),
      venues: matches.map((m) => m.venue).filter((v) => Number.isFinite(v?.latitude) && Number.isFinite(v?.longitude)),
    };
  });
  return Response.json({ available: true, competitions }, { headers: { "Cache-Control": "private, max-age=60" } });
}
