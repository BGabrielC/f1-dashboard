import { ImageResponse } from "next/og";
import { getDriverStandings, getSeasons } from "@/lib/jolpica";
import { constructorColor } from "@/lib/teamColors";

export const revalidate = 1800;

const size = { width: 1200, height: 630 };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const seasons = await getSeasons();
  const requested = Number(searchParams.get("season"));
  const season = seasons.includes(requested) ? requested : seasons[0];

  const { standings } = await getDriverStandings(season);
  const top = standings.slice(0, 5);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#0a0a0a",
        color: "#fafafa",
        padding: "64px",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div
          style={{
            width: "14px",
            height: "48px",
            background: "#e8002d",
            borderRadius: "9999px",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 44, fontWeight: 700 }}>F1 Dashboard</span>
          <span style={{ fontSize: 24, color: "#a1a1aa" }}>
            Season {season} · Drivers&apos; championship
          </span>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {top.map((row) => {
          const team = row.Constructors.at(-1);
          const color = team ? constructorColor(team.constructorId) : "#8b8b8b";

          return (
            <div
              key={row.Driver.driverId}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "20px",
                fontSize: 30,
              }}
            >
              <span style={{ width: "56px", color: "#a1a1aa" }}>
                {row.position}
              </span>
              <span
                style={{
                  width: "14px",
                  height: "28px",
                  background: color,
                  borderRadius: "9999px",
                }}
              />
              <span style={{ flex: 1 }}>
                {row.Driver.givenName} {row.Driver.familyName}
              </span>
              <span style={{ color: "#a1a1aa", fontSize: 24 }}>
                {team?.name}
              </span>
              <span style={{ fontWeight: 700 }}>{row.points}</span>
            </div>
          );
        })}
      </div>

      <span style={{ fontSize: 20, color: "#71717a" }}>Data by Jolpica F1</span>
    </div>,
    size,
  );
}
