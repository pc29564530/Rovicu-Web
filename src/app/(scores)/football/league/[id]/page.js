import Competition, { competitionMetadata } from "@/components/scores/Competition";

export const generateMetadata = ({ params }) => competitionMetadata("football", params);

export default function CompetitionPage({ params, searchParams }) {
  return <Competition sport="football" params={params} searchParams={searchParams} />;
}
