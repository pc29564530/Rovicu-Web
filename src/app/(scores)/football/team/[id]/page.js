import Team, { teamMetadata } from "@/components/scores/Team";

export const generateMetadata = ({ params }) => teamMetadata("football", params);

export default function TeamPage({ params, searchParams }) {
  return <Team sport="football" params={params} searchParams={searchParams} />;
}
