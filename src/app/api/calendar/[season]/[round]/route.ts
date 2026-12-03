import { buildIcs, icsFilename } from "@/lib/calendar";
import { getSchedule } from "@/lib/jolpica";

export const revalidate = 1800;

// The weekend as an .ics download. The schedule is already cached, so this
// adds no new requests.
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/calendar/[season]/[round]">,
) {
  const { season: seasonParam, round: roundParam } = await ctx.params;
  const season = Number(seasonParam);
  const round = Number(roundParam);

  if (!Number.isFinite(season) || !Number.isFinite(round)) {
    return new Response("Not found", { status: 404 });
  }

  const race = (await getSchedule(season)).find(
    (item) => Number(item.round) === round,
  );
  const ics = race ? buildIcs(race) : null;

  if (!race || !ics) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${icsFilename(race)}"`,
      "Cache-Control": "public, max-age=300, s-maxage=1800",
    },
  });
}
