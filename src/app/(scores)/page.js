import { redirect } from "next/navigation";
import HomeHero from "@/components/home/HomeHero";
import HomeMatches from "@/components/home/HomeMatches";
import { AppCard, ExploreLinks, Features } from "@/components/home/HomeLinks";

export const metadata = {
  title: "Rovicu — Live scores, tournaments and your sports community",
  description:
    "Follow live football, cricket and badminton scores, discover competitions and teams, organize tournaments and connect with players on Rovicu.",
};

// The scores used to live here. Their filters without ?sport= (which this
// page's own links always carry) are an old link, and belong to Explore.
const OLD_FILTERS = ["tab", "date", "show", "country", "gender", "comp"];

export default async function HomePage({ searchParams }) {
  const sp = await searchParams;
  if (!sp.sport && OLD_FILTERS.some((k) => k in sp)) {
    redirect(`/explore?${new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string"))}`);
  }
  return (
    <main>
      <HomeHero />
      <div className="relative mx-auto flex max-w-[1280px] flex-col gap-5 px-4 pb-10 sm:px-5">
        <Features />
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <HomeMatches sp={sp} />
          <aside className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
            <ExploreLinks />
            <AppCard />
          </aside>
        </div>
      </div>
    </main>
  );
}
