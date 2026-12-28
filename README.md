<a href="https://jkyyang.github.io"><img src="docs/homepage.webp" width="100%" alt="A pixel-art map of North America with orders on signs over their cities, and two trains and a plane waiting in the station below"></a>

# jkyyang.github.io

Jack Yang's homepage is a simple résumé. The [full version](https://jkyyang.github.io/full) has trains, planes and a small transport game that lies over it once the sky's edge on the first screen is pulled far enough over the words. A round lasts two minutes. Cargo, passengers and private-jet customers drop onto cities. Pick one, compare three vehicles, and send it by train (cheap, slow) or plane (fast, costly) to get it there in time. Trains follow the real Class I rail network. Planes fly the great circle.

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
| Vehicles: speed and cost | `src/data/vehicles.ts` |
| Orders, pay and the length of a round | `src/lib/game.ts` |
| What happens in a round | `src/lib/round.ts` |
| The game's screen | `src/components/game.tsx`, with `signs.tsx` for the map and `station.tsx` for the bays |
| The game's look and sizes | `src/app/game.css`, `src/lib/layout.ts` |
| The start and the end of a round | `src/components/start.tsx`, `src/components/finish.tsx`, on the board in `place.tsx` |
| The switch between game and résumé | `src/components/modules.tsx`, with `edge.tsx` for the way in and `leave.tsx` for the way back |
| The simple page at `/` | `src/components/simple/` |
| The full page at `/full`: its order and layout | `src/components/resume.tsx` |
| The first screen: its words and fields, its picture, and the edge between them | `src/components/resume.tsx` and `fields.tsx`, `scene.tsx`, `edge.tsx` |
| The living skyline: the board that turns, its tiles, the evening | `src/components/skyline.ts`, `flaps.ts`, `evening.ts` |
| The stations and the name board | `src/components/stations.tsx`, `letters.ts` |
| Which trains and planes go to which city | `src/data/rides.ts` |
| How trains and planes come, wait and leave | `src/lib/traffic.ts` |
| The timeline | `src/components/timeline.tsx`, with its geometry in `timeline-plan.ts` and its movement in `timeline-motion.ts` |
| What moves on the map | `src/lib/use-loop.ts`, `src/lib/paint.ts`, `src/lib/track.ts` |
| How routes are found | `src/lib/rail.ts` (trains), `src/lib/flight.ts` (planes) |

## Generated files

| Files | Made by |
|---|---|
| `public/art/vehicles/` | `python3 scripts/draw_vehicles.py` |
| `public/art/skylines/`, `src/data/skylines.ts` | `python3 scripts/draw_skylines.py` |
| `public/art/sprites/` | `node scripts/build_pixel_vehicles.mjs`, after the vehicles |
| `public/art/game/` | `python3 scripts/draw_game_ui.py` |
| `public/rail/` map and network | `python3 scripts/build_rail_network.py <VisNARN>/public/data <Natural Earth folder>` |
| `public/rail/` map pictures | `node scripts/build_map_pictures.mjs`, after the network script |
| The [GitHub profile](https://github.com/jkyyang) banner and buttons | `node scripts/build_profile_banner.mts <profile repo>` |

## Sources

- Rail lines: North American Rail Network, US Bureau of Transportation Statistics, through [VisNARN](https://github.com/jkyyang/VisNarn).
- Coastline and lakes: Natural Earth.
- Vehicles are drawn in the colours of the real ones, from memory and photos. Their names and emblems belong to their owners. This site isn't connected with any railway or airline.
- Started from [research-website-template](https://github.com/tovacinni/research-website-template) (MIT).
