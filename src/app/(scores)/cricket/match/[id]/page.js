import SportMatch, { matchMetadata } from "@/components/scores/SportMatch";

export const generateMetadata = ({ params }) => matchMetadata("cricket", params);

export default function CricketMatchPage({ params, searchParams }) {
  return <SportMatch sport="cricket" params={params} searchParams={searchParams} />;
}
