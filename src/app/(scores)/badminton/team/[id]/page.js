import Team, { teamMetadata } from "@/components/scores/Team";

export const generateMetadata = ({ params }) => teamMetadata("badminton", params);

export default function TeamPage({ params, searchParams }) {
  return <Team sport="badminton" params={params} searchParams={searchParams} />;
}
