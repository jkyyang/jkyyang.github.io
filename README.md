<a href="https://jkyyang.github.io"><img src="docs/homepage.webp" width="100%" alt="A map of North America with cargo and passengers waiting in cities, and a train passing in front"></a>

# jkyyang.github.io

Jack Yang's homepage has two parts: a small transport game that fills the first screen, and a résumé that slides over it. In the game, cargo, passengers and private-jet customers drop onto cities. Pick one, then send it by train (cheap, slow) or plane (fast, costly) to get it there in time and collect the city's stamp. Trains follow the real Class I rail network. Planes fly the great circle.

**[Open the site](https://jkyyang.github.io)**

## Run

```
npm install
npm run dev     # http://localhost:3000
npm run build   # writes the static site to out/
```

Pushing to `main` deploys to GitHub Pages. Built with Next.js, React and Tailwind CSS.

## Where things are

The design rules are in [DESIGN.md](DESIGN.md).

| To change | Edit |
|---|---|
| Any text on the page | `src/data/` |
| Vehicles: speed, cost and map colours | `src/data/vehicles.ts` |
| Orders, pay, costs and speeds | `src/lib/game.ts` |
| The game's screen | `src/components/game.tsx` and the ticket, map and foreground beside it |
| The switch between game and résumé | `src/components/modules.tsx` |
| The résumé's layout | `src/components/resume.tsx` |
| How vehicles move | `src/lib/use-game.ts`, `src/lib/track.ts` |
| How routes are found | `src/lib/rail.ts` (trains), `src/lib/flight.ts` (planes) |
| The split-flap cards | `src/components/flaps.tsx` |

## Generated files

| Files | Made by |
|---|---|
| `public/art/` vehicles and scenery | `python3 scripts/draw_vehicles.py` |
| `public/art/orders/` cargo and people | `python3 scripts/draw_orders.py` |
| `public/art/stamps/` city stamps | `python3 scripts/stamps/draw.py` |
| `public/rail/` map and network | `python3 scripts/build_rail_network.py <VisNARN>/public/data <Natural Earth folder>` |
| The [GitHub profile](https://github.com/jkyyang) banner and buttons | `node scripts/build_profile_banner.mts <profile repo>` |

## Sources

- Rail lines: North American Rail Network, US Bureau of Transportation Statistics, by way of [VisNARN](https://github.com/jkyyang/VisNarn).
- Coastline and lakes: Natural Earth.
- Vehicles are drawn in the colours of the real ones, from memory and photos. This site isn't connected with any railway or airline.
- Started from [research-website-template](https://github.com/tovacinni/research-website-template) (MIT).
