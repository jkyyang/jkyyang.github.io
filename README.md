# jkyyang.github.io

Jack Yang's homepage, built with Next.js and Tailwind CSS and served by GitHub Pages.

- `src/data/`: all the text on the page. Edit these files to update it.
- `src/lib/rail.ts` and `src/lib/flight.ts`: the train and plane routes on the map at the top.
- `public/art/`: the train and plane drawings.
- `public/rail/`: the rail network, made from VisNARN's data with
  `python3 scripts/build_rail_network.py <VisNARN>/public/data`.

```
npm install
npm run dev     # http://localhost:3000
npm run build   # writes the static site to out/
```

Pushing to `main` deploys the site.

Started from [research-website-template](https://github.com/tovacinni/research-website-template) (MIT).
