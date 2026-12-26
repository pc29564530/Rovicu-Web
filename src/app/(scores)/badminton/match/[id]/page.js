import SportMatch, { matchMetadata } from "@/components/scores/SportMatch";

export const generateMetadata = ({ params }) => matchMetadata("badminton", params);

export default function BadmintonMatchPage({ params, searchParams }) {
  return <SportMatch sport="badminton" params={params} searchParams={searchParams} />;
}
