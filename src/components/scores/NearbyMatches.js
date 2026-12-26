"use client";

import { useEffect, useState } from "react";
import { genderOf, groupByTournament, isLive } from "@/lib/football";
import MatchRow, { TournamentHeader } from "./MatchRow";
import { LocationPrompt, NearbyBar, Notice, Retry, km, useVisitorPoint } from "./LocationGate";

// NearbyMatches is the Nearby filter of Matches: it asks for the visitor's
// location, then lists the local matches organisers run within the chosen
// distance on the selected day.
export default function NearbyMatches({ sport, date, gender }) {
  const loc = useVisitorPoint();
  const { point } = loc;
  const [radius, setRadius] = useState(10);
  const [attempt, setAttempt] = useState(0);
  // The last answer and the request it answers: { key, status, matches }.
  const [result, setResult] = useState(null);

  const key = point ? new URLSearchParams({ sport, date, lat: String(point.lat), lng: String(point.lng), radius: String(radius) }).toString() : null;
  useEffect(() => {
    if (!key) return;
    let off = false;
    fetch(`/api/nearby?${key}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((body) => {
        if (!off) setResult({ key, status: body.available === false ? "unavailable" : "ready", matches: body.matches ?? [] });
      })
      .catch(() => {
        if (!off) setResult({ key, status: "error", matches: [] });
      });
    return () => {
      off = true;
    };
  }, [key, attempt]);

  if (!loc.supported || !point) return <LocationPrompt loc={loc} what={`${sport} matches`} />;

  const state = result?.key === key ? result.status : "loading";
  const matches = state === "ready" ? result.matches : [];
  const shown = matches.filter((m) => gender === "all" || genderOf(m) === gender);
  const groups = groupByTournament(shown).sort((a, b) => Number(b.matches.some(isLive)) - Number(a.matches.some(isLive)));

  return (
    <div className="border-t border-sc-line">
      <NearbyBar radius={radius} setRadius={setRadius} loc={loc} />

      {state === "loading" && <p className="border-t border-sc-line px-4 py-12 text-center text-sc-muted">Finding matches near you…</p>}
      {state === "error" && (
        <Notice title="Nearby matches didn’t load" text="Something went wrong on our side. Try again in a moment.">
          <Retry onClick={() => { setResult(null); setAttempt((n) => n + 1); }} />
        </Notice>
      )}
      {state === "unavailable" && (
        <Notice title="Nearby is coming to the website soon" text="For now, local tournaments near you are in the Rovicu app." />
      )}
      {state === "ready" &&
        (groups.length === 0 ? (
          <Notice
            title={`No local ${sport} matches within ${radius} km on this day`}
            text={radius < 50 ? "Try a wider distance, or another day." : "Try another day, or start a tournament of your own in the Rovicu app."}
          />
        ) : (
          groups.map((g) => (
            <section key={g.tournament?.public_id ?? "other"}>
              <TournamentHeader tournament={g.tournament} sport={sport} linked={false} />
              {g.matches.map((m) => (
                <MatchRow
                  key={m.public_id}
                  m={m}
                  sport={sport}
                  href={m.source === "external" ? undefined : null}
                  note={placeOf(m, point)}
                />
              ))}
            </section>
          ))
        ))}
    </div>
  );
}

// placeOf is the venue line of a local match: "Kochi · 3.2 km away".
function placeOf(m, point) {
  const v = m.venue;
  if (!v) return null;
  const d = Number.isFinite(v.latitude) && Number.isFinite(v.longitude) ? km(point, { lat: v.latitude, lng: v.longitude }) : null;
  const dist = d == null ? null : d < 1 ? "under 1 km" : `${d.toFixed(d < 10 ? 1 : 0)} km away`;
  return [v.name || v.city, dist].filter(Boolean).join(" · ") || null;
}
