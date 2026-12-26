import { isSport } from "@/lib/football";
import { apiOrigin, nearbyMatches, readQuery } from "@/lib/nearby";

// GET /api/nearby?sport=&date=YYYY-MM-DD&lat=&lng=&radius=
// The local matches organisers run near the visitor on that day.

const bad = (error) => Response.json({ error }, { status: 400 });

export async function GET(request) {
  const p = new URL(request.url).searchParams;
  const q = readQuery(p, isSport);
  if (q.error) return bad(q.error);
  const date = p.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return bad("date must be YYYY-MM-DD");

  const origin = apiOrigin();
  if (!origin) return Response.json({ error: "not configured" }, { status: 503 });
  try {
    const body = await nearbyMatches(origin, { ...q, date });
    return Response.json(body, { headers: { "Cache-Control": "private, max-age=30" } });
  } catch {
    return Response.json({ error: "nearby matches are unavailable" }, { status: 502 });
  }
}
