import { isSport, search } from "@/lib/football";

// GET /api/search?sport=&q= — suggestions for the header search box.
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const q = params.get("q") ?? "";
  const sport = isSport(params.get("sport")) ? params.get("sport") : "football";
  const results = await search(q, { limit: 5, sport });
  return Response.json(results, {
    headers: { "Cache-Control": "public, max-age=30, s-maxage=60" },
  });
}
