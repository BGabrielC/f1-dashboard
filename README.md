# F1 Dashboard

Formula 1 dashboard with standings, title scenarios, calendar, race pages and driver and constructor statistics. Live data from [Jolpica F1](https://api.jolpi.ca/ergast/f1) (Ergast-compatible), with no database and no required API keys.

Demo: [f1-dashboard.gabrielcutas.com](https://f1-dashboard.gabrielcutas.com/)

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + shadcn/ui (Base UI)
- Recharts
- Biome + Vitest
- Docker

## Data sources

- [Jolpica F1](https://api.jolpi.ca/ergast/f1) (CC BY-NC-SA 4.0, non-commercial use): standings, calendar, results, qualifying, pit stops and laps. Server-side cache and a dedicated notice when the rate limit is reached.
- [OpenF1](https://openf1.org) (CC BY-NC-SA 4.0, non-commercial use): additional race data for the analysis (optional, never breaks the page). Team radio recordings are © Formula 1 and are only linked.
- [Open-Meteo](https://open-meteo.com) (CC BY 4.0; the free API is for non-commercial use only): weekend weather forecast.
- [TheSportsDB](https://www.thesportsdb.com): driver photos, only those it marks as Creative Commons and always with their attribution.
- [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) (MIT): circuit layouts, drawn as custom SVG.

## Features

- **Home**: countdown to the next race, podium of the last one, top 5 drivers and constructors and points progression.
- **Standings**: drivers and constructors, with a season picker (1950–present) and a progression chart.
- **Scenarios**: who is still mathematically in the title fight, what the leader needs and a simulator for the next race.
- **Calendar**: one card per race grouped by month; each one opens the circuit page.
- **Race/circuit page**: layout, results, qualifying analysis, positions gained and lost, pit stops, fastest lap and average speed, lap charts, weather forecast, tickets link and weekend export to `.ics`.
- **Driver**: profile with photo, season results, career totals, progression and comparison with their teammate.
- **Constructor**: drivers, points, season results and reliability (retirements by cause).
- **Global search** for drivers, constructors and circuits with autocomplete (`/` or ⌘K).
- **FAQ** with the points system, and an Open Graph image with the top 5 drivers.

## Commands

```bash
npm install
npm run dev            # development
npm run build          # production build
npm run start          # production server
npm run typecheck      # types
npm run lint           # Biome
npm run format         # Biome (write)
npm test               # Vitest
npm run build:layouts  # regenerates the circuit layouts (needs network)
```

## Environment variables

| Variable | Required | Use |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | Public domain for the Open Graph images. Set at build time; defaults to the production one. |
| `THESPORTSDB_API_KEY` | No | Your own TheSportsDB key; without it the shared free key is used. |

## License and notices

The code is licensed under the [MIT License](LICENSE). The data, images and trademarks shown by the app belong to their owners and keep their own terms: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Unofficial fan project, not associated with the Formula 1 companies. F1, FORMULA ONE, FORMULA 1, FIA FORMULA ONE WORLD CHAMPIONSHIP, GRAND PRIX and related marks are trademarks of Formula One Licensing B.V.
