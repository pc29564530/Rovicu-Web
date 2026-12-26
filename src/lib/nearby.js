// The backend's nearby matches (/public/:sport/nearby), shared by the
// Nearby filters' routes. Server only: it reads ROVICU_API_HOST.

export const RADII = new Set([10, 25, 50]);
const MAX_PAGES = 3; // the backend lists 20 matches a page

const STATUS = { notstarted: "scheduled", inprogress: "live", finished: "finished" };

// toRow turns the backend's match into the shape the site's match rows use.
export function toRow(m) {
  const status = m.status?.code === "halftime" ? "halftime" : (STATUS[m.status?.type] ?? m.status?.type ?? "scheduled");
  const team = (t) => (t ? { public_id: t.public_id, name: t.name, short_name: t.short_name, logo_url: t.logo_url, country: t.country } : null);
  const winner = m.winner_code === 1 ? m.home_team : m.winner_code === 2 ? m.away_team : null;
  return {
    public_id: m.public_id,
    source: m.source,
    start_time: m.start_timestamp,
    status,
    status_detail: m.status?.detail ?? null,
    current_minute: m.status?.minute ?? null,
    round: m.round,
    match_type: m.format,
    home_team: team(m.home_team),
    away_team: team(m.away_team),
    home_score_text: m.home_score?.display || null,
    away_score_text: m.away_score?.display || null,
    result_summary: m.result_text ?? null,
    winner: team(winner),
    tournament: m.tournament
      ? { public_id: m.tournament.public_id, name: m.tournament.name, country: m.tournament.country, logo_url: m.tournament.logo_url }
      : null,
    venue: m.venue ? { name: m.venue.name, city: m.venue.city, latitude: m.venue.latitude, longitude: m.venue.longitude } : null,
  };
}

// readQuery checks the Nearby routes' query: sport, lat, lng and radius.
// It returns { error } or { sport, lat, lng, radius }.
export function readQuery(p, isSport) {
  const sport = p.get("sport");
  const lat = Number(p.get("lat"));
  const lng = Number(p.get("lng"));
  const radius = Number(p.get("radius") ?? 10);
  if (!isSport(sport)) return { error: "unknown sport" };
  if (!p.get("lat") || !p.get("lng") || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return { error: "a valid lat and lng are required" };
  if (!RADII.has(radius)) return { error: "radius must be 10, 25 or 50" };
  return { sport, lat, lng, radius };
}

export function apiOrigin() {
  const host = process.env.ROVICU_API_HOST;
  if (!host) return null;
  return (host.startsWith("http") ? host : `https://${host}`).replace(/\/$/, "");
}

// nearbyMatches lists the matches within radius km of the point on the day
// (YYYY-MM-DD, India time), in the site's row shape. The point is rounded to
// about 1 km before it leaves the site. Returns { available: false } when
// the backend has no nearby route, and throws when it fails.
export async function nearbyMatches(origin, { sport, date, lat, lng, radius }) {
  const q = new URLSearchParams({
    lat: lat.toFixed(2),
    lng: lng.toFixed(2),
    radius: String(radius),
    start_timestamp: `${date}T00:00:00+05:30`,
  });
  const matches = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await fetch(`${origin}/public/${sport}/nearby?${q}`, { cache: "no-store" });
    if (res.status === 404) return { available: false, matches: [] };
    if (!res.ok) throw new Error(`nearby ${res.status}`);
    const body = await res.json();
    matches.push(...(body.data ?? []));
    if (!body.meta?.has_more || !body.meta?.last_row) break;
    q.set("cursor", body.meta.last_row);
  }
  return { available: true, matches: matches.map(toRow) };
}
