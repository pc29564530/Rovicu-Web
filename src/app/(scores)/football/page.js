import { permanentRedirect } from "next/navigation";

// Football's scores live on the home page; old /football links keep their
// filters.
export default async function FootballPage({ searchParams }) {
  const sp = await searchParams;
  const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string")).toString();
  permanentRedirect(q ? `/?${q}` : "/");
}
