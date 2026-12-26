import Explore from "@/components/scores/Explore";

export const metadata = {
  title: "Badminton live scores, fixtures and results — Rovicu",
  description: "Live badminton scores, fixtures, results and competitions, by date, country and gender.",
};

export default function BadmintonPage({ searchParams }) {
  return <Explore sport="badminton" searchParams={searchParams} />;
}
