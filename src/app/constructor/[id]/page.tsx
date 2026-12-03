import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConstructorView } from "@/components/ConstructorView";
import {
  getConstructor,
  getConstructorDrivers,
  getConstructorSeasonResults,
  getConstructorSeasons,
  getConstructorStandings,
} from "@/lib/jolpica";

export const revalidate = 1800;

export async function generateMetadata({
  params,
}: PageProps<"/constructor/[id]">): Promise<Metadata> {
  const { id } = await params;
  const team = await getConstructor(id);

  return { title: team?.name };
}

export default async function Page({
  params,
  searchParams,
}: PageProps<"/constructor/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [team, seasons] = await Promise.all([
    getConstructor(id),
    getConstructorSeasons(id),
  ]);

  if (!team && seasons.length === 0) {
    notFound();
  }

  const requested = Number(query.season);
  const season = seasons.includes(requested)
    ? requested
    : (seasons[0] ?? new Date().getUTCFullYear());

  const [standings, drivers, results] = await Promise.all([
    getConstructorStandings(season),
    getConstructorDrivers(season, id),
    getConstructorSeasonResults(season, id),
  ]);

  const standing =
    standings.standings.find((item) => item.Constructor.constructorId === id) ??
    null;
  const resolved = team ?? standing?.Constructor ?? null;

  if (!resolved) {
    notFound();
  }

  return (
    <ConstructorView
      season={season}
      seasons={seasons}
      team={resolved}
      position={standing ? Number(standing.position) : null}
      points={standing?.points ?? "0"}
      wins={standing?.wins ?? "0"}
      drivers={drivers}
      results={results}
    />
  );
}
