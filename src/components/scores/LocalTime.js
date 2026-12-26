"use client";

import { useSyncExternalStore } from "react";

const FORMATS = {
  time: { hour: "2-digit", minute: "2-digit", hour12: false },
  date: { weekday: "short", day: "numeric", month: "short" },
  datetime: { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false },
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false },
};

const subscribe = () => () => {};

// LocalTime renders a timestamp in the viewer's own time zone. The server
// renders it in India time; the browser swaps in local time after hydration.
export default function LocalTime({ iso, format = "time", className }) {
  const local = useSyncExternalStore(subscribe, () => true, () => false);
  if (!iso) return null;
  const opts = { ...FORMATS[format], ...(local ? {} : { timeZone: "Asia/Kolkata" }) };
  const text = new Intl.DateTimeFormat("en-GB", opts).format(new Date(iso));
  return (
    <time dateTime={iso} className={className}>
      {text}
    </time>
  );
}
