import Explore from "@/components/scores/Explore";

// Explore opens on football; cricket and badminton have their own URLs.
export const metadata = {
  title: "Explore live scores, fixtures and results — Rovicu",
  description: "Live football, cricket and badminton scores, fixtures, results and competitions, by date, country and gender.",
};

export default function ExplorePage({ searchParams }) {
  return <Explore sport="football" searchParams={searchParams} />;
}
