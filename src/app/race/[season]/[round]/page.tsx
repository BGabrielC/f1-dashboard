import { notFound, redirect } from "next/navigation";
import { getRaceResults, getSchedule } from "@/lib/jolpica";

export const revalidate = 1800;

// The race page was consolidated into the circuit page, which renders the same
// weekend with the full track drawing. Existing links are kept working.
export default async function Page({
  params,
}: PageProps<"/race/[season]/[round]">) {
  const { season: seasonParam, round: roundParam } = await params;
  const season = Number(seasonParam);
  const round = Number(roundParam);

  if (!Number.isFinite(season) || !Number.isFinite(round)) {
    notFound();
  }

  const results = await getRaceResults(season, round);
  const race =
    results ??
    (await getSchedule(season)).find((item) => Number(item.round) === round);

  if (!race) {
    notFound();
  }

  redirect(
    `/circuits/${race.Circuit.circuitId}?season=${season}&round=${round}`,
  );
}
