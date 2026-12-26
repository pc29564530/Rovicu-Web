import Explore from "@/components/scores/Explore";

// The home page is the scores explorer, opening on football.
export const metadata = {
  title: "Rovicu — Live scores, fixtures and results",
  description: "Live football, cricket and badminton scores, fixtures, results and competitions, by date, country and gender.",
};

export default function HomePage({ searchParams }) {
  return <Explore sport="football" searchParams={searchParams} />;
}
