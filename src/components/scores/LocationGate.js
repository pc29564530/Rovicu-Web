"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

const KEY = "rovicu:nearby-point";

// The point is kept for this tab only, so changing the day, sport or tab
// does not ask the browser again. Saving it notifies the subscribers below.
const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
function readSaved() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
function savePoint(p) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
  listeners.forEach((fn) => fn());
}
function parsePoint(raw) {
  try {
    const p = JSON.parse(raw ?? "null");
    return p && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? p : null;
  } catch {
    return null;
  }
}
const canLocate = () => typeof navigator !== "undefined" && "geolocation" in navigator;

// useVisitorPoint is the visitor's location for the Nearby filters: the
// saved point (or null), what asking for it is doing (idle | asking | denied
// | failed), whether the browser can locate at all, and locate() to ask.
// It locates straight away when the visitor has already allowed it.
export function useVisitorPoint() {
  const saved = useSyncExternalStore(subscribe, readSaved, () => null);
  const point = useMemo(() => parsePoint(saved), [saved]);
  const supported = useSyncExternalStore(subscribe, canLocate, () => true);
  const [geo, setGeo] = useState("idle");

  const locate = useCallback(() => {
    if (!canLocate()) return;
    setGeo("asking");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        savePoint({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeo("idle");
      },
      (err) => setGeo(err.code === err.PERMISSION_DENIED ? "denied" : "failed"),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
    );
  }, []);

  useEffect(() => {
    if (point || !canLocate()) return;
    let off = false;
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((s) => {
        if (off) return;
        if (s.state === "granted") locate();
        else if (s.state === "denied") setGeo("denied");
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [point, locate]);

  return { point, geo, supported, locate };
}

// LocationPrompt is what a Nearby filter shows before it has a point: the
// ask, the turned-off and the not-found notices. Null once there is a point.
// what names the list: "cricket matches", "cricket competitions".
export function LocationPrompt({ loc, what }) {
  const { point, geo, supported, locate } = loc;
  if (!supported) {
    return <Notice title="Your browser can’t share a location" text="Open Rovicu in a browser with location support, or use the Rovicu app." />;
  }
  if (point) return null;
  if (geo === "idle" || geo === "asking") {
    return (
      <Notice
        title={`See ${what} near you`}
        text="Allow your location to see the local tournaments organisers run around you. It is only used to find what’s near you."
      >
        <button
          type="button"
          onClick={locate}
          disabled={geo === "asking"}
          className="flex min-h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-bold text-sc-bg hover:opacity-90 disabled:opacity-60"
        >
          <PinIcon />
          {geo === "asking" ? "Waiting for permission…" : "Use my location"}
        </button>
      </Notice>
    );
  }
  if (geo === "denied") {
    return (
      <Notice
        title="Location is turned off for Rovicu"
        text="To see what’s near you, allow location for this site in your browser’s site settings (the icon left of the address), then try again."
      >
        <Retry onClick={locate} />
      </Notice>
    );
  }
  return (
    <Notice title="We couldn’t find your location" text="Check that location services are on for this device, then try again.">
      <Retry onClick={locate} />
    </Notice>
  );
}

const RADII = [10, 25, 50];

// NearbyBar is the distance chips and "Update my location" above a nearby
// list.
export function NearbyBar({ radius, setRadius, loc }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
      <div role="group" aria-label="Distance" className="flex items-center gap-1.5 text-[13px]">
        <span className="text-sc-muted">Within</span>
        {RADII.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRadius(r)}
            aria-pressed={radius === r}
            className={`flex min-h-[30px] items-center rounded-full px-3 font-semibold ${
              radius === r ? "bg-sc-accent text-white" : "bg-sc-raised hover:bg-sc-line"
            }`}
          >
            {r} km
          </button>
        ))}
      </div>
      <button type="button" onClick={loc.locate} className="flex min-h-[30px] items-center gap-1.5 text-[13px] font-semibold text-sc-accent hover:underline">
        <PinIcon />
        {loc.geo === "asking" ? "Locating…" : "Update my location"}
      </button>
    </div>
  );
}

// km is the distance between two points on the Earth.
export function km(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function Notice({ title, text, children }) {
  return (
    <div className="flex flex-col items-center gap-3 border-t border-sc-line px-6 py-12 text-center">
      <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-full bg-sc-raised text-sc-accent">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 11l18-8-8 18-2-8z" />
        </svg>
      </span>
      <strong className="text-sm font-semibold">{title}</strong>
      {text && <p className="max-w-sm text-sc-muted">{text}</p>}
      {children}
    </div>
  );
}

export function Retry({ onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-10 items-center rounded-lg bg-sc-raised px-4 text-sm font-semibold hover:bg-sc-line">
      Try again
    </button>
  );
}

export function PinIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11l18-8-8 18-2-8z" />
    </svg>
  );
}
