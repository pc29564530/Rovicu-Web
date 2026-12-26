import Competition, { competitionMetadata } from "@/components/scores/Competition";

export const generateMetadata = ({ params }) => competitionMetadata("badminton", params);

export default function CompetitionPage({ params, searchParams }) {
  return <Competition sport="badminton" params={params} searchParams={searchParams} />;
}
