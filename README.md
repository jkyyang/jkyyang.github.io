<a href="https://jkyyang.github.io"><img src="docs/homepage.webp" width="100%" alt="A map of North America with cargo and passengers waiting in cities, and a train passing in front"></a>

# jkyyang.github.io

Jack Yang's homepage has two parts: a résumé, and a small transport game that lies over it once opened. Pull or press the line on the first screen to open the game. In it, cargo, passengers and private-jet customers drop onto cities. Pick one, then send it by train (cheap, slow) or plane (fast, costly) to get it there in time. Trains follow the real Class I rail network. Planes fly the great circle.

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
| The game's screen | `src/components/game.tsx`, with `panel.tsx` and `game-map.tsx` beside it |
| The switch between game and résumé | `src/components/modules.tsx` |
| The résumé's layout | `src/components/resume.tsx` |
| The timeline | `src/components/timeline.tsx`, with its geometry in `timeline-plan.ts` and its movement in `timeline-motion.ts` |
| How vehicles move | `src/lib/use-game.ts`, `src/lib/track.ts` |
| How routes are found | `src/lib/rail.ts` (trains), `src/lib/flight.ts` (planes) |

## Generated files

| Files | Made by |
|---|---|
| `public/art/vehicles/` | `python3 scripts/draw_vehicles.py` |
| `public/rail/` map and network | `python3 scripts/build_rail_network.py <VisNARN>/public/data <Natural Earth folder>` |
| `public/rail/` map pictures | `node scripts/build_map_pictures.mjs`, after the network script |
| The [GitHub profile](https://github.com/jkyyang) banner and buttons | `node scripts/build_profile_banner.mts <profile repo>` |

## Sources

- Rail lines: North American Rail Network, US Bureau of Transportation Statistics, through [VisNARN](https://github.com/jkyyang/VisNarn).
- Coastline and lakes: Natural Earth.
- Vehicles are drawn in the colours of the real ones, from memory and photos. Their names and emblems belong to their owners. This site isn't connected with any railway or airline.
- Started from [research-website-template](https://github.com/tovacinni/research-website-template) (MIT).
