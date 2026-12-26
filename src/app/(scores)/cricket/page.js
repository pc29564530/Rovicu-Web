import Explore from "@/components/scores/Explore";

export const metadata = {
  title: "Cricket live scores, fixtures and results — Rovicu",
  description: "Live cricket scores, fixtures, results and competitions, by date, country and gender.",
};

export default function CricketPage({ searchParams }) {
  return <Explore sport="cricket" searchParams={searchParams} />;
}
