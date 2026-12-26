/* eslint-disable @next/next/no-img-element -- remote player photo from the data provider */
import { notFound } from "next/navigation";
import { getPlayer } from "@/lib/football";
import { Panel } from "@/components/scores/Tabs";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const p = await getPlayer(id);
  return { title: p ? `${p.name} — Rovicu` : "Player — Rovicu" };
}

export default async function PlayerPage({ params }) {
  const { id } = await params;
  const p = await getPlayer(id);
  if (!p) notFound();
  const attrs = p.attributes ?? {};
  const facts = [
    ["Position", attrs.position],
    ["Nationality", attrs.nationality],
    ["Date of birth", p.date_of_birth && new Date(p.date_of_birth).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })],
    ["Height", attrs.height],
    ["Preferred foot", attrs.foot],
  ].filter(([, v]) => v);

  return (
    <div>
      <header className="border-b border-sc-line bg-gradient-to-b from-sc-raised to-sc-bg">
        <div className="mx-auto flex max-w-[1080px] items-center gap-4 px-4 py-6 sm:px-5">
          {p.photo_url ? (
            <img src={p.photo_url} alt="" width={88} height={88} className="h-[88px] w-[88px] rounded-full bg-sc-raised object-cover" />
          ) : (
            <span className="grid h-[88px] w-[88px] place-items-center rounded-full bg-sc-raised text-2xl font-bold">{p.name[0]}</span>
          )}
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{p.name}</h1>
            {attrs.position && <p className="mt-1 text-sm text-sc-muted">{attrs.position}</p>}
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-[1080px] px-4 py-4 sm:px-5">
        <Panel title="Player info">
          {facts.length ? (
            <dl className="grid grid-cols-2 gap-4 px-4 pb-4 sm:grid-cols-4">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-sc-muted">{k}</dt>
                  <dd className="mt-0.5 font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="px-4 pb-5 text-sc-muted">More player details are coming soon.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
