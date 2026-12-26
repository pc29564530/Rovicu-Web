import Team, { teamMetadata } from "@/components/scores/Team";

export const generateMetadata = ({ params }) => teamMetadata("cricket", params);

export default function TeamPage({ params, searchParams }) {
  return <Team sport="cricket" params={params} searchParams={searchParams} />;
}
