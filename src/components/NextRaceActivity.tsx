import { NextRacePill } from "@/components/NextRacePill";
import { CIRCUIT_LAYOUTS } from "@/lib/circuitLayouts";
import { getCurrentSeason, getSchedule } from "@/lib/jolpica";
import { getNextRace } from "@/lib/season";

// Loads the next race for the live activity capsule. If Jolpica fails, it is
// simply not shown.
export async function NextRaceActivity() {
  try {
    const season = await getCurrentSeason();
    const race = getNextRace(await getSchedule(season));

    if (!race) {
      return null;
    }

    return (
      <NextRacePill
        season={season}
        round={Number(race.round)}
        circuitId={race.Circuit.circuitId}
        name={race.raceName}
        date={race.date}
        time={race.time}
        layout={CIRCUIT_LAYOUTS[race.Circuit.circuitId] ?? null}
      />
    );
  } catch {
    return null;
  }
}
