<a href="https://jkyyang.github.io"><img src="docs/homepage.webp" width="100%" alt="The homepage: Jack Yang's introduction beside a map of North America with trains and planes running"></a>

# jkyyang.github.io

Jack Yang's homepage. The first screen is a small transport game: a city has cargo to send, and you choose a train (cheap, slow) or a plane (fast, costly) to get it there in time. Trains follow the real Class I rail network. Planes fly the great circle.

**[Open the site](https://jkyyang.github.io)**

## Run

```
npm install
npm run dev     # http://localhost:3000
npm run build   # writes the static site to out/
```

Pushing to `main` deploys to GitHub Pages. Built with Next.js, React and Tailwind CSS.

## Where things are

| To change | Edit |
|---|---|
| Any text on the page | `src/data/` |
| The list of vehicles and their map colours | `src/data/vehicles.ts` |
| Cargo, pay, costs and speeds | `src/lib/game.ts` |
| How vehicles move | `src/lib/use-game.ts`, `src/lib/track.ts` |
| How routes are found | `src/lib/rail.ts` (trains), `src/lib/flight.ts` (planes) |
| The split-flap cards | `src/components/flaps.tsx` |

## Generated files

| Files | Made by |
|---|---|
| `public/art/` vehicles and scenery | `python3 scripts/draw_vehicles.py` |
| `public/rail/` map and network | `python3 scripts/build_rail_network.py <VisNARN>/public/data <Natural Earth folder>` |
| The [GitHub profile](https://github.com/jkyyang) banner and buttons | `node scripts/build_profile_banner.mts <profile repo>` |

## Sources

- Rail lines: North American Rail Network, US Bureau of Transportation Statistics, by way of [VisNARN](https://github.com/jkyyang/VisNarn).
- Coastline and lakes: Natural Earth.
- Vehicles are drawn in the colours of the real ones, from memory and photos. This site isn't connected with any railway or airline.
- Started from [research-website-template](https://github.com/tovacinni/research-website-template) (MIT).
