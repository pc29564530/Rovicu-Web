import ScoresHeader from "@/components/scores/ScoresHeader";
import ScoresFooter from "@/components/scores/ScoresFooter";
import SportsBar from "@/components/scores/SportsBar";
import { SPORTS, getLiveMatches } from "@/lib/football";

export default async function ScoresLayout({ children }) {
  const counts = await Promise.all(SPORTS.map(([k]) => getLiveMatches(k)));
  const live = Object.fromEntries(SPORTS.map(([k], i) => [k, counts[i].length]));
  return (
    <div className="flex min-h-full flex-1 flex-col bg-sc-bg font-score text-[13px] leading-[18px] text-white">
      <ScoresHeader />
      <SportsBar sports={SPORTS} live={live} />
      <div className="flex-1">{children}</div>
      <ScoresFooter />
    </div>
  );
}
