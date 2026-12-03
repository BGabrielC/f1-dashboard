import { CircuitsView } from "@/components/CircuitsView";
import { CIRCUIT_LAYOUTS, type CircuitLayoutShape } from "@/lib/circuitLayouts";
import { buildSeasonCircuits } from "@/lib/circuits";
import { getSchedule, getSeasonPodiums, getSeasons } from "@/lib/jolpica";

export const revalidate = 1800;

export default async function Page({ searchParams }: PageProps<"/circuits">) {
  const params = await searchParams;
  const seasons = await getSeasons();
  const requested = Number(params.season);
  const season = seasons.includes(requested) ? requested : seasons[0];

  const [schedule, results] = await Promise.all([
    getSchedule(season),
    getSeasonPodiums(season),
  ]);

  const circuits = buildSeasonCircuits(schedule, results);
  const layouts: Record<string, CircuitLayoutShape> = {};

  for (const item of circuits) {
    const layout = CIRCUIT_LAYOUTS[item.circuitId];

    if (layout) {
      layouts[item.circuitId] = layout;
    }
  }

  return (
    <CircuitsView
      season={season}
      seasons={seasons}
      circuits={circuits}
      layouts={layouts}
    />
  );
}
