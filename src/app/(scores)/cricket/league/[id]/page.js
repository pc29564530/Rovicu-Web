import Competition, { competitionMetadata } from "@/components/scores/Competition";

export const generateMetadata = ({ params }) => competitionMetadata("cricket", params);

export default function CompetitionPage({ params, searchParams }) {
  return <Competition sport="cricket" params={params} searchParams={searchParams} />;
}
