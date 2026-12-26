"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { genderOfTournament } from "@/lib/football";
import Crest from "./Crest";
import { LocationPrompt, NearbyBar, Notice, Retry, km, useVisitorPoint } from "./LocationGate";

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

// statusOf places a nearby competition by its matches this week: live when a
// match is on now or it has played and has more to play, upcoming when its
// first match is still ahead, finished when its last one has passed.
function statusOf(c, now) {
  if (c.live) return "live";
  const first = c.first ? Date.parse(c.first) : NaN;
  const last = c.last ? Date.parse(c.last) : NaN;
  if (first > now) return "upcoming";
  if (last < now) return "finished";
  return "live";
}

// NearbyCompetitions is the Nearby filter of Competitions: the local
// competitions with a match within the chosen distance from three days ago
// to three days ahead, narrowed by gender.
export default function NearbyCompetitions({ sport, gender }) {
  const loc = useVisitorPoint();
  const { point } = loc;
  const [radius, setRadius] = useState(10);
  const [attempt, setAttempt] = useState(0);
  // The last answer, when it came and the request it answers: { key, at, status, competitions }.
  const [result, setResult] = useState(null);

  const key = point ? new URLSearchParams({ sport, lat: String(point.lat), lng: String(point.lng), radius: String(radius) }).toString() : null;
  useEffect(() => {
    if (!key) return;
    let off = false;
    fetch(`/api/nearby-competitions?${key}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((body) => {
        if (!off) setResult({ key, at: Date.now(), status: body.available === false ? "unavailable" : "ready", competitions: body.competitions ?? [] });
      })
      .catch(() => {
        if (!off) setResult({ key, status: "error", competitions: [] });
      });
    return () => {
      off = true;
    };
  }, [key, attempt]);

  if (!loc.supported || !point) return <LocationPrompt loc={loc} what={`${sport} competitions`} />;

  const state = result?.key === key ? result.status : "loading";
  const now = result?.at ?? 0;
  const shown = (state === "ready" ? result.competitions : [])
    .filter((c) => gender === "all" || genderOfTournament(c) === gender)
    .map((c) => ({ ...c, status: statusOf(c, now), distance: nearest(c, point) }))
    .sort((a, b) => Number(b.live) - Number(a.live) || (a.distance ?? 1e9) - (b.distance ?? 1e9));

  return (
    <div className="border-t border-sc-line">
      <NearbyBar radius={radius} setRadius={setRadius} loc={loc} />

      {state === "loading" && <p className="border-t border-sc-line px-4 py-12 text-center text-sc-muted">Finding competitions near you…</p>}
      {state === "error" && (
        <Notice title="Nearby competitions didn’t load" text="Something went wrong on our side. Try again in a moment.">
          <Retry onClick={() => { setResult(null); setAttempt((n) => n + 1); }} />
        </Notice>
      )}
      {state === "unavailable" && (
        <Notice title="Nearby is coming to the website soon" text="For now, local tournaments near you are in the Rovicu app." />
      )}
      {state === "ready" &&
        (shown.length === 0 ? (
          <Notice
            title={`No local ${sport} competitions within ${radius} km this week`}
            text={radius < 50 ? "Try a wider distance." : "Start a tournament of your own in the Rovicu app."}
          />
        ) : (
          <ul>
            {shown.map((c) => (
              <li key={c.public_id}>
                <Row c={c} sport={sport} />
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}

function Row({ c, sport }) {
  const dist = c.distance == null ? null : c.distance < 1 ? "under 1 km" : `${c.distance.toFixed(c.distance < 10 ? 1 : 0)} km away`;
  const when =
    c.status === "upcoming" && c.first
      ? `Starts ${DAY.format(new Date(c.first))}`
      : c.status === "finished" && c.last
        ? `Last match ${DAY.format(new Date(c.last))}`
        : null;
  const body = (
    <>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white p-1">
        <Crest src={c.logo_url} name={c.name} size={24} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-semibold">{c.name}</h2>
        <p className="truncate text-xs text-sc-muted">
          {[dist, `${c.count} ${c.count === 1 ? "match" : "matches"} this week`].filter(Boolean).join(" · ")}
        </p>
      </div>
      <span className={`flex shrink-0 items-center gap-1.5 text-xs ${c.live ? "font-semibold text-sc-live" : "text-sc-muted"}`}>
        {c.status === "live" && <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full bg-sc-live ${c.live ? "live-dot" : ""}`} />}
        {c.live ? "Live now" : c.status === "live" ? "In progress" : when}
      </span>
    </>
  );
  const cls = "flex min-h-[60px] items-center gap-3 border-t border-sc-line px-3 py-2";
  // Local competitions run in the app have no page on the site yet.
  return c.source === "external" ? (
    <Link href={`/${sport}/league/${c.public_id}`} className={`${cls} hover:bg-sc-raised`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

// nearest is the distance in km to the competition's closest venue, or null.
function nearest(c, point) {
  const d = (c.venues ?? []).map((v) => km(point, { lat: v.latitude, lng: v.longitude }));
  return d.length ? Math.min(...d) : null;
}
