# Design standards

The one place for this site's rules. Read it before changing how anything looks, reads or plays. When a rule changes, change it here in the same commit.

## The page

- Two modules: the **résumé**, and the **game**, which lies over it once opened. Scrolling never opens the game. Only the round handle on the landscape of the first screen opens it, pulled to the left or pressed, on every size. "Résumé", pressed or pulled to the right, Escape and Back close it. The résumé then takes the game's place in the history, so Back never leads into the game again. A round then waits, paused.
- The page never moves by itself.
- Résumé order: who I am, Education with Experience, Projects, Publications, Contact.
- With a wheel or keys the page moves one screen at a time and holds at each: about, education with experience, projects with papers, contact. A part taller than the window scrolls freely inside. Under a finger the page scrolls freely and no script moves it. Nothing is cut off or scrolls sideways.
- Education comes before experience, and on a computer both are on one screen.
- Every screen fits a window of 1280×593, which is Windows at 150%. Below 660px high the air goes first, then the pictures. Text stays at 14px or more.
- Check at 1215×756, 1440×900, 1288×700, 1142×720, 1280×593, 1920×1000, 2560×1300, 1024×768, 820×1180, 390×844, 390×664 and 320×640.

## Look

| Colour | Day | Night | For |
|---|---|---|---|
| Sky | `#0f5bd0` | `#0b1f4b` | The sky of the landscape and Contact |
| Land | `#2b7a52` | `#1f5f40` | Land |
| Ink | `#0e1a30` | `#e4eff8` | Text, bars, second actions |
| Paper | `#ffffff` | `#0e1a30` | Page, order tags |
| Blue, green | `#0f5bd0`, `#2b7a52` | `#7db0ff`, `#5fc493` | Lines, headings and links |

- Every colour that changes at night is a variable in `src/app/globals.css`, with both values there. Three files repeat what a variable can't reach: `scripts/skylines/common.py` holds the blues of the skylines for day and night, `public/art/track-night.svg` holds the night land and track bed, and `src/lib/terrain.ts` darkens the painted map. The day's other values are greys and pale blues of these.
- Night is the same place after dark: ink and paper change places, the sky goes dark, small square stars come out over the city, and its windows and lamps light up. Main buttons keep `#0f5bd0` and `#2b7a52` with white words. Trains, planes and photographs keep their real colours, except the navy Gulfstream, which turns lighter so that it shows. In the game's list the other vehicles have a light outline at night. The game's map is painted darker.
- The sun over the landscape turns night on and the moon turns it off. On a phone or tablet the landscape is a strip over the name, 128px high, with the sun and the handle on it. It is the only switch. The page follows the system until the visitor presses it, then keeps their choice. The change spreads in a circle from the sun or moon, and is instant when motion is reduced. See `src/lib/night.ts`.
- A mark too dark for the night has `data-dark` and turns white, a deep one has `data-deep` and turns lighter, a sheet of paper has `data-whole` and dims a little, and a round crest that is clear inside has `data-seal` and gets a white ground.

- Type is Barlow, kept modest: section headings about 32px at 1440 wide, text about 16px. The words beside a project or paper grow with the window, from 16px to 22px. No giant words. Names on the map are small plain white type.
- Spacing is in steps of 4px. Controls in a row have equal widths, so a word that changes moves nothing. The links on About are as wide as their words, with equal gaps, and the one that changes stands last.
- `npm run qa` checks the whole site against this file, and a push that fails is not published: see [Checks](#checks).
- Emoji appear once: the greeting beside the name in the résumé.
- Keep it simple. If something can be left out, leave it out.
- On a computer the content of a screen fills the window from the bar to the foot. On Projects and Publications words, pictures and controls reach the bottom edge, with the skyline large beside them. On Contact the city, the train and the footer fill what the form leaves. No band higher than a tenth of the screen is plain air.
- Projects and Publications share one screen on a computer. On the left stands an index of all items along two vertical lines, blue for projects and green for publications, oldest first, each with a small picture, its year at a station and its title. The chosen one is shown large on the right: picture, title, place, links, keywords. A small train stands at the chosen station. A click, the left and right keys, a push sideways or the bar choose another, and the pictures pass through the frame like the cars of a train, 4px apart. On a phone or tablet the items stand one under the other along the same lines. No boxes, colour bands, counts or grey labels. On a computer the screen is four tiles that fill the window to the foot: the index from the top to the foot with its rows sharing the height, the picture from the bar to the right edge, under it, 4px apart, the words in one column, and beside them the city as a window in full colour, cut by the edge of the screen, with the skyline a little larger than the window, so that two or three buildings are in view. Every item has a city of its own, which comes in with its picture. A drawing is highest in its middle and runs out at both ends, so the window shows the middle of a city and sways slowly over it, and never stops at the bare ground between two. An item's links stand on the foot line, or its keywords if it has none. No text stands on the city, and no band at the foot is left to the city alone. Where the picture would get less than 0.44 of the height, or the window less than ten letters wide, the window closes and the words lie in two columns. All of it follows from the type size and the number of items in `work.module.css`. Only the spacing gets tighter in windows under 820 and 660px high.
- The bar is a railway line with a station for each part, in the order of the page, and a train at the part on show. The profile links stand apart from the timeline.
- Not used: yellow as an accent, cream or beige, red themes, gradients in the interface, underlined links, pill shapes, generic icons.
- Real vehicles and landmarks keep their real colours, yellow included.
- The game is pixel art: 4px map pixels, 2px vehicle pixels, never blurred, and dark outlines on the sprites. No shadows or glows. The résumé stays flat, with plain colours and thin lines.
- Paper pictures are parts of figures from the papers, in `public/images/papers/`. A paper with nothing but tables shows the top of its first page, on pale sky. No film stills or real people from a dataset.
- Orders bounce when they land. No flat stacked bands.
- Windows sends `prefers-reduced-motion` for everyone who turned "Animation effects" off. It stops only what moves the whole screen (turning a page, opening the game, "Tada!"). Trains, planes, skylines, the timeline and cards keep moving. See `src/lib/motion.ts`.

## Words

- No em dashes, worn-out words such as "seamless", or sentences built as "not just X but Y" or "from X to Y".
- No taglines, no helper sentences, no invented claims. If the design needs a sentence to explain it, change the design.
- Text is 14px or larger. Text on the site is in English and lives in `src/data/`.
- Papers have no author lists.
- After today the work line goes on as planned track. Pulled along, it brings in the last station, "Next stop: your team?", with a burst of pixels the first time and a link to Contact. It stays until it is pulled back.
- Degrees show what was studied and what was researched, never "Project" or "Tasks", and no years as a label. Jobs show their field or project, then the tasks.
- Procor is written "Procor (UTLX, Marmon Rail)". VisNARN is "Used at Procor", TurnerBox is "Developed at Everyday Design Studio, Simon Fraser University".
- Home is Mississauga, Ontario. It is not marked on the map.
- On a phone or tablet the train runs down the left edge through Education, crosses a yard of parallel tracks to the right edge, turning from green to blue, and runs down through Experience. Text is always left-aligned. In Experience its block stands against the rail on the right. Oldest to newest, and the train follows the scrolling both ways, back up the page too.
- Every job and degree has the same lines in the same order: title, team or lab, company or school, city, dates, advisor or manager with a link, keywords. A line with nothing to say is left out.
- The timeline's tracks carry years but no names: each one leads to its crest.
- Trains stand on a track with sleepers, over a thin strip of land, the same on About and Contact. Green is never a large empty block.
- About is white under the text, with the track and the land going on pale at its foot, and one landscape in full colour to the right of a line. No skyline stands behind the text. The line can be pulled and springs back. Pulled to the left the landscape covers the text, the game opens and, the first time, "Tada!" lands on it. On a phone or tablet it keeps clear of the dialog. The way back mirrors this: the game's left edge follows the pull, closes past a third of the width and springs back before that.
- The bar's train can be pulled to any station and the page follows. The game has no station.
- About is read in three steps. First the name, the slogan at half its size, and what Jack is seeking as a blue station sign that leads to Contact. Then the skills, small and grey with ink labels. Last, at the foot of the screen, two lines that share their columns: the place and the games, then the links. The free height goes above the name and above the foot.
- The sign is the only solid shape and the only coloured sign beside the landscape. The slogan is all ink, always smaller than the sign.
- The skills on About are plain text without logos. Off duty shows the two games as their logos, 32px high, or 28px in a short window. In projects and papers a tool or venue shows its logo before the name, from `src/components/names.tsx`.
- Every opening of the page is reported to the owner's service, `src/components/visit.tsx`, with the nickname once one is given in the game. The footer says what is recorded and for how long, on one line at 1280px. When one changes, change the other, and the `notice` rule with them. A page that Chrome loads ahead is reported once it is shown. There is no dialog for it: the start of the game says beside its button that the nickname is sent.
- If a script fails to load, the page loads itself again once the files are there.
- The six ways to find Jack (Email, LinkedIn, GitHub, Google Scholar, Steam, Discord) stand at the foot of About as plain ink words of one size, each with its logo and no tile behind it. From 1200px wide they are one line, and the second starts under the skills. Contact does not repeat them.
- On a wide window every screen fits the window. The lint measures it.
- About shows a skill set: Software, Data, AI, Cloud, IoT, a line each, only names of skills on the résumé, strongest first. No sentences about what was built, and no office tools such as Power BI.
- A figure on white is laid on pale sky and shown whole.
- A paper shows its authors' own keywords, then the method, the result if there is one, and the venue.
- After sending, the thanks take the place of the form.
- A plane that leaves runs level, then pulls up, with its nose along the path. On About its nose waits at 0.618 of the sky.
- Contact opens with "Write to me" and says what to write about.
- Behind the trains the skylines of ten cities drift by: Toronto, Mississauga, Hamilton, Chicago, Vancouver, Hong Kong, Shanghai, Chongqing, Chengdu, Lanzhou. A visit starts with the CN Tower near the right edge. They are drawn by `scripts/draw_skylines.py`, with one file a city in `scripts/skylines/`.
- One city is one group with one outline, read at a glance like its best known photograph: one highest point, shoulders, and a slope down to both ends. Its buildings stand side by side and overlap. The open sky lies above the group and between one city and the next, never between its buildings. The group takes about two thirds of the picture. Every picture ends in the same low land, so any two join.
- A city is known by three to five landmarks, drawn large and right in the strongest blue, and by its land: river, hills, harbour, lake, mountains. Everything behind them is one quiet mass in a paler blue, with flat tops, hardly any detail and few windows. Never a row of boxes in changing blues. What is far from the group in reality (a bridge, a mountain, an old house on the other bank) leans on it or closes one end. Heights keep the real proportions among the towers of one city, or the proportions seen from the place of its best known view: in Shanghai the Oriental Pearl stands in the very middle and nearest, so it is the tallest. Small things (a bridge, a wheel, the panda on IFS) are larger than life.
- Flat shapes in three blues for depth, with a few pale details. No gradients, blurs, shadows or outlines. By day no window is lit: facades show their floors and a sunlit side, roofs their tiles, mountains their layers and snow. At night the blues are darker and still stand off the sky. Windows are lit unevenly over the whole height of the landmarks, mostly pale and about one in four warm, with lamps on bridges and roofs, a red light on the tallest towers and a few reflections on water. Warm light is only in windows and lamps. The far blue of the night is close to the sky, so a mass that carries many lit windows takes the middle blue at night.
- A picture is under 40 kB, with few paths. The page loads the pictures of the time of day in use, and the others once it has settled. If the sun or moon is pressed before they have come, the old skyline stays until they are there: the sky is never empty. The train stays the brightest and most colourful thing.
- On a computer the skyline of Projects, Publications and Contact has no height in pixels: it takes the room the content leaves. On About it is 48% of the window high, between 240 and 432px. Beside the words of a project or paper it is as high as those words. On Contact it takes all the height under the form, up to half the window (more in a tall, narrow one), and what remains makes the message and the fleet larger. The train before it is lower where the skyline is low. On a phone or tablet it is 280px high, faded on white under Projects and Publications, and 248px on Contact, with clear air over the train, under the cards and under the button.
- The form on Contact is light: clear fields with a white line under each, never white boxes, and it lines up with the fleet: the first field with the four tiles, the button with the foot of the fleet.
- Contact has the form on the left and an index of the fleet on the right: four tiles for the places (Canada, US, Asia, Freight), and under them the vehicles of the chosen place only, as large pictures with names: on a computer four columns, one under each tile, and on a phone two. On a computer the heading, the form and the fleet stand side by side in the upper half, and the city has the lower half. The rows of a place share the height, so a short list has more air. A plane's tail stands right over its name. An error stands under the heading, left of the button, and moves nothing. Never the whole fleet at once, and nothing half in view. The visitor picks the one that takes the message. It waits on the line at the bottom and leaves when the message is sent, and a thank-you takes the place of the form. Private jets carry their real model names. The chosen one has a white line around its own shape, never a filled box.
- The timeline is a fifth longer than a wide window. The window follows the trains to today, then the line can be pulled back and forth, and a little way into the years ahead. A train can be tugged and springs back, and a click on the line or a crest sends the train there, with the solid colour of the track always ending at its front, where the crest hops. Work runs on past today, off the page.
- About lists skills from the résumé, not the job or degree, which the next screen shows. Beside it trains and planes come, wait and leave in turn. They can be tugged and spring back, and a click sends them off.
- The crest or company logo is the larger mark, and the line drawing beside it is smaller.
- Places are written "City, Province", with no country and no short form. Advisors and managers link to their own pages.

## The game

- A round is 120 seconds, and one second is one hour. It starts with $1,000 when the first order lands. A vehicle that can't arrive before the end can't be sent, and what arrives in the last moment counts.
- The start is a dialog over the dimmed map: "2 minutes, $1,000", a nickname with "Start", the best three, "Play without a name" and "Résumé". Start never waits for the network. Without a name nothing is sent, and the panel says "Guest".
- The clock stands between the name and the money at every size, in a column that never changes its width. In the last ten hours it is solid blue. It doesn't pulse. A screen reader hears 60, 30 and 10 hours left.
- Pause, a hidden tab and the résumé stop the clock and leave the round paused. Orders and prices are hidden meanwhile, and no new orders come. No countdown.
- The purpose is transport: choose an order, compare what each vehicle charges, send one by clicking it or dragging it onto the order. A finger drags a vehicle by its picture, in any direction, and scrolls the list anywhere else.
- Prices are for comparing: one vehicle a row, prices in one right-aligned column, cheapest first. On time comes before late, then what the visitor can't afford, and last what would arrive after the end. Rows are grouped again only for another order or balance. One that becomes too slow in between is closed where it stands, so nothing moves under the pointer. One order is always chosen, so prices always show.
- Over the panel the wheel only scrolls the list, never the page.
- The panel stands beside the map and nothing but orders lies on the map. Names, money and titles are Jersey 10 at 30 and 20. The rest is Barlow at 16 and 14.
- Orders are small white text tags that drop onto cities. The money earned rises behind them. No stickers or pictures. Any vehicle can take any order.
- Every vehicle has its own speed and cost. In each group a faster vehicle costs more, and none is both faster and cheaper than another.
- Speeds follow the real order. Planes are close to real cruise speeds, a few km/h apart where the real ones tie. Trains are scaled up from real averages. Money is made up.
- Some orders are too urgent for any train. The rest are timed for one train, so slower ones come late. Late orders pay half.
- Trains follow the real rail network, from city to city. Planes fly the great circle, from airport to airport.
- Routes are stepped pixels that keep the real bends: sleepers for a railway, a solid white great circle for a flight. The part travelled is bright and the rest faint.
- The land is painted once per window size, and again when night or day falls, from `public/rail/terrain.webp`.
- The chosen vehicle is shown large above the list, but not in a short window, where the prices need the room. Trains on the map have a front and two cars, one on a phone.
- A city is a round dot with its name. An airport is a square with a plane and its IATA code. Airports show only while a flight uses them. A vehicle near a side of the map is never cut off.
- At zero a dialog shows the result, a place to add it, the best five and the visitor's own row at its place. Its heading takes the focus, then and after a score is added, so a late Enter presses nothing. An added score stays there until the next round. "New game" starts at once with the same name, there and in the panel. A score is sent only when the visitor presses the button, beside the words "Your name and city will appear on the leaderboard". No IP address is stored.
- A round is not saved. The browser keeps only the last nickname and the id of its own score.
- A dialog exists only while the game is open, and keeps clear of a phone's keyboard.
- It must stay fast: the land and tracks are pictures painted once, and only vehicles, routes and labels are live. The map's files load when the handle is taken or the game opens, never for the résumé alone. See `src/lib/load.ts`.

## Drawings

| | Box | Rules |
|---|---|---|
| Trains | 4200×130 | Side view, front at the right edge, wheels at y=109 |
| Planes | 1100×260 | Side view, nose to the right |
| Stamps | 100×100 | Simple line drawings in one colour, a few strokes. One beside each job and school, in `public/art/marks/`, named after the crest file. Never in the game |

- The game shows pixel sprites built from these drawings by `scripts/build_pixel_vehicles.mjs`, 2 CSS pixels to one of art.
- A train ends on a whole car, with clear space at both ends of its picture, because all of it can roll by.
- All drawings come from scripts in `scripts/`. Change the script, not the SVG. Only the track strips and the stars, a few squares each, are written by hand.
- Railway and airline vehicles carry their real names and emblems. Private jets, orders and stamps carry none. Transparent background, no `<text>`, ids that start with the file name.
- A new vehicle needs a drawing, `speed` and `perKm`.

## Checks

| Tool | Reads | Checks |
|---|---|---|
| ESLint, `eslint.config.mjs` | TypeScript | Code mistakes, class names (4px steps, no shadows, gradients, pills or underlines, colours, text size), "City, Province" |
| Stylelint, `stylelint.config.mjs` | CSS files | Code mistakes, palette, 4px steps, no shadows, gradients or underlines |
| TypeScript | All code | Types |
| Design lint, `scripts/design-lint/page.mjs` | The built site in Chrome, at every size above, by day and at night | Look: type, colours, contrast, alignment, gaps, overlaps, cut-off text, tap sizes, dead bands, order of headings and years |
| | | `wording`: em dashes, worn-out words, "not just X but Y", "from X to Y". Paper titles are left out |
| | | `skyline`: every city has its picture, by day and at night. `skyline row`: the cities fill the width all the time |
| | | `notice`: the footer names everything that is recorded of a visit |
| | | Movement and speed: trains and their track, the night switch, nothing shifts when a button's word changes, frames, sizes |

- `npm run lint` runs the first three. `npm run lint:design` runs the last, after `npm run build`.
- Both lints read the palette from `src/app/globals.css`.
- A new rule in the design lint needs a planted fault in `scripts/design-lint/faults.mjs`. `npm run lint:design -- --self-test` plants them all.
