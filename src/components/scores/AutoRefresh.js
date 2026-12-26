"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// AutoRefresh re-fetches the page's server data every `seconds` while the tab
// is visible — used on pages showing live matches.
export default function AutoRefresh({ seconds = 30 }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
