# Design standards

The one place for this site's rules. Read it before changing how anything looks, reads or plays. When a rule changes, change it here in the same commit.

## The page

- Two modules: the **résumé**, and the **game**, which lies over it once opened. Scrolling never opens the game. Only the knob on the sky's edge of the first screen opens it, on every size: pulled far towards the words, to the left on a computer and up on a phone or tablet, or sent there by a key. "Résumé", pressed or pulled to the right, Escape and Back close it. In a round Escape pauses first. The résumé then takes the game's place in the history, so Back never leads into the game again. A round then waits, paused.
- The page never moves by itself.
- Résumé order: who I am, Education with Experience, Projects, Publications, Contact.
- With a wheel or keys the page moves one screen at a time and holds at each: about, education with experience, projects with papers, contact. A part taller than the window scrolls freely inside. Under a finger the page scrolls freely and no script moves it. Nothing is cut off or scrolls sideways.
- Education comes before experience, and on a computer both are on one screen.
- Every screen fits a window of 1280×593, which is Windows at 150%. Below 660px high the air goes first, then the pictures. Text stays at 14px or more.
- Check at 1215×756, 1440×900, 1288×700, 1142×720, 1280×593, 1920×1000, 2560×1300, 1024×768, 820×1180, 390×844, 390×664 and 320×640.

## The simple page

`/` is the simple page, `src/components/simple`: no trains, no planes, no game. The full page has its own address, `/full`, so nothing of it loads here. `/simple` was the first address of this page and still answers. Each page links to the other at the top of its first screen. Its words come from the same files in `src/data`, and search engines are sent to the simple page.

- Ink on paper. Blue is only for links and for the one stroke that shows the way: under the bar's word, and beside the open project.
- Five parts: the name, the timeline without its trains, projects, papers, writing. Headings are ink, not blue or green, and one weight lighter than on the full page.
- The skyline stands at the foot of the first and the last screen, pale, and drifts. On the first it is drawn from left to right once.
- Projects and papers show one item at a time. The screen stays while the page scrolls through them: the stroke beside the open name fills, then the next name opens and its picture follows from below. A press on a name goes there. The page scrolls freely, no script holds it.
- An item says what it is, what it is built with or where it was published, and its links. Nothing else.
- `reel` in the design check opens every item at every size and expects it to fit.

## Look

| Colour | Day | Night | For |
|---|---|---|---|
| Sky | `#0f5bd0` | `#0b1f4b` | The sky of the landscape and Contact |
| Land | `#2b7a52` | `#1f5f40` | Land |
| Ink | `#0e1a30` | `#e4eff8` | Text, bars, second actions |
| Paper | `#ffffff` | `#0e1a30` | Page |
| Blue, green | `#0f5bd0`, `#2b7a52` | `#7db0ff`, `#5fc493` | Lines, headings and links |

- Every colour that changes at night is a variable in `src/app/globals.css`, with both values there. Four files repeat what a variable can't reach: `scripts/skylines/common.py` holds the blues of the skylines for day and night, `public/art/track-night.svg` holds the night land and track bed, `scripts/draw_game_ui.py` draws the game's boxes and places twice, and `src/lib/terrain.ts` darkens the painted map. The day's other values are greys and pale blues of these, and in the game also wood, brick and the red of a late order.
- Night is the same place after dark: ink and paper change places, the sky goes dark, small square stars come out over the city, and its windows and lamps light up. Main buttons keep `#0f5bd0` and `#2b7a52` with white words, and in the game a slightly darker green. Trains, planes and photographs keep their real colours, except the navy Gulfstream, which turns lighter so that it shows. The game's map is painted darker, and its scenes have their own pictures for the night.
- The sun in the sky turns night on and the moon turns it off. On a phone or tablet it stands on the paper, above the name. It is the only switch. The page follows the system until the visitor presses it, then keeps their choice. On About the switch starts an evening of about four seconds, `src/components/evening.ts`: the sun sinks behind the city, the city and the sky darken, the windows light in two waves, the moon rises, and the rest of the page changes in one short fade once the sun has gone, on a phone or tablet at once. Morning is the same backwards in half the time. Another press turns it round where it is. Elsewhere on the page, with less movement asked for, or when the evening's pictures don't come within 1.5 seconds, the page just changes. See `src/lib/night.ts`.
- A mark too dark for the night has `data-dark` and turns white, a deep one has `data-deep` and turns lighter, a sheet of paper has `data-whole` and dims a little, and a round crest that is clear inside has `data-seal` and gets a white ground.

- Type is Barlow, kept modest: section headings about 32px at 1440 wide, text about 16px. The words beside a project or paper grow with the window, from 16px to 22px. No giant words. The game has its own type, see [The game](#the-game).
- Spacing in the résumé is in steps of 4px. Controls in a row have equal widths, so a word that changes moves nothing. The links on About are as wide as their words, with equal gaps.
- `npm run qa` checks the whole site against this file, and a push that fails is not published: see [Checks](#checks).
- Emoji appear once: the greeting beside the name in the résumé.
- Keep it simple. If something can be left out, leave it out.
- One screen asks little of a reader who touches nothing: one thing that leads, at most five kinds of thing beside it, one of them a picture, and nothing that needs reading twice. A list of more than seven items to read waits until it is asked for, in a place kept for it, and can always be reached by a press as well as by a pull. The ten stations of About are no such list: they are one control without words, and only the name of the city in view stands beside them. More is the visitor's choice, never the page's.
- On a computer the content of a screen fills the window from the bar to the foot. On About the sky and the train do that, and the paper beside them keeps its air: it is the place where the fields open. On Projects and Publications words, pictures and controls reach the bottom edge, with the skyline large beside them. On Contact the city, the train and the footer fill what the form leaves. Elsewhere no band higher than a tenth of the screen is plain air.
- Projects and Publications share one screen on a computer. On the left stands an index of all items along two vertical lines, blue for projects and green for publications, oldest first, each with a small picture, its year at a station and its title. The chosen one is shown large on the right: picture, title, place, links, keywords. A small train stands at the chosen station. A click, the left and right keys, a push sideways or the bar choose another, and the pictures pass through the frame like the cars of a train, 4px apart. On a phone or tablet the items stand one under the other along the same lines. No boxes, colour bands, counts or grey labels. On a computer the screen is four tiles that fill the window to the foot: the index from the top to the foot with its rows sharing the height, the picture from the bar to the right edge, under it, 4px apart, the words in one column, and beside them the city as a window in full colour, cut by the edge of the screen. Left of the window the same city goes on behind the words and the index as a pale silhouette, as faint as on a phone, with the skyline a little larger than the window, so that two or three buildings are in view. Every item has a city of its own, which comes in with its picture. A drawing is highest in its middle and runs out at both ends, so the window shows the middle of a city and sways slowly over it, and never stops at the bare ground between two. An item's links stand on the foot line, or its keywords if it has none. No text stands on the city in full colour, and no band at the foot is left to the city alone. Where the picture would get less than 0.44 of the height, or the window less than ten letters wide, the window closes, the words lie in two columns and the pale city stays behind them. All of it follows from the type size and the number of items in `work.module.css`. Only the spacing gets tighter in windows under 820 and 660px high.
- The bar is a railway line with a station for each part, in the order of the page, and a train at the part on show. The profile links stand apart from the timeline.
- Not used: yellow as an accent, cream or beige, red themes, gradients in the interface, underlined links, pill shapes, generic icons.
- Real vehicles and landmarks keep their real colours, yellow included.
- The game is pixel art with dark outlines. The résumé stays flat, with plain colours and thin lines. No shadows or glows in either.
- Paper pictures are parts of figures from the papers, in `public/images/papers/`. A paper with nothing but tables shows the top of its first page, on pale sky. No film stills or real people from a dataset.
- The large picture of a paper is its own figure, followed by a drawing that explains it, `src/components/explain.tsx` with one file per paper in `src/lib/explain/`. The still picture stays in the index, and in the frame until the drawing can start. The figure, by its name in the paper, and three steps stand as stations on a line under it, each with a name of one or two words and one or two short sentences. When the drawing comes into view they play one after another, six seconds each, and then it rests. A chosen step plays and stays. Lines and words take the colours of the page, and only pictured things have their own: the filmed room, the tables, the hand. The words are 13px or larger. What a drawing shows is in the paper: the frequencies, the order in which the signals change, the numbers of a shot, the names of the tools and roles. What the podcast paper only proposes is worded as "could". On the lamp the pointer is the hand, the step waits meanwhile, and the gesture is read from the four signals alone.
- No flat stacked bands.
- Windows sends `prefers-reduced-motion` for everyone who turned "Animation effects" off. It stops only what moves the whole screen (turning a page, opening the game, "Tada!", the opening of About and the spring of the sky's edge) and what decorates the game: there nothing drops, rises, rolls in, takes off or blinks. The résumé's trains, planes, timeline and cards keep moving, and so do the vehicles on the game's map, as that is the game. The skyline of About is so large that it stands still too: no tile turns, nothing drifts or lives in it, the city changes at once with its train and the evening is a plain change. See `src/lib/motion.ts`.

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
- About is words on paper, the sky over their right part, and one train along the foot of both, on a track over a strip of land. Nothing cuts the train. No line is drawn where paper and sky meet, only the knob stands there, with an arrow each way. No skyline stands behind the words.
- The sky's edge sets how much About tells. It has three resting places. **Light**, where it starts, with the sky from half the window: the name, the sign, the slogan, one row with the names of the fields, the links, and the picture. **Full**, with the sky from three quarters: every field open side by side with all its skills, Off duty with the two games, Steam and Discord, and Mississauga at the end of the foot. **Game**, where the sky has covered all the words and the game opens, the first time with "Tada!". On a phone or tablet "Tada!" keeps clear of the board. Whichever way the visitor comes back from the game, About is light.
- The edge follows the hand. Towards full the fields open one after another, each once the paper has room for it. Towards the game each word stays until the sky comes to it and goes just before, and the plane grows with the sky. Nothing wraps anew, jumps, is cut by the edge or lies on something else at any place between: the words are laid out once, for the widest paper. Let go, it settles with a soft spring at the next place if it was pulled 80px towards it, else where it was, and past half of the way to the game it runs on there. Past full it gives a little and holds.
- Only the knob takes the mouse, so the sign works to its very end. A press on it changes light to full and back, and never opens the game: that takes a pull far enough for the knob to turn green. It is a slider named "Density" that says "Game", "Light" or "Full": the arrow keys go one place, Home and End to the ends, and Enter and Space do what a press does. Its focus ring is for the keyboard and goes around the knob. With less movement asked for it changes at once. Without scripts there is no knob, the page is as wide as the full one, and every word stands in a plain list.
- On a phone or tablet the sky lies under the words and its edge lies across, with the knob in the middle and arrows up and down. Pulled down 80px or tapped, the row gives way to a block for each field, one under the other, and the page grows by that much. Pulled up or tapped again, the page closes and goes back to its top. Pulled up from there, the sky rises over the words, and the city and the train stay where they are.
- Whatever shows only on the full page can be had by a press as well: a mouse that points at a field shows what is in it and closes it when it leaves, a press or a tap keeps it open, and a second press or Escape closes it. One at a time. The knob opens all of them, and back from the full page or the game it is light again. A small arrow beside each name shows that it opens.
- The way back from the game mirrors the way in: the game's left edge follows the pull, closes past a third of the width and springs back before that.
- The bar's train can be pulled to any station and the page follows. The game has no station.
- About opens in one movement, over in a little more than two seconds. The name is there from the start. The train runs the length of the page, and the sign with what Jack is seeking runs along above it, both fronts side by side. Where the sign meets the sky, the plane climbs out in the same line. The slogan, the row of fields and the links come in behind, all of them within 1.2 seconds. The arrow on the sign moves last, once. It is made with styles alone, so it needs no script, and with less movement asked for, on paper or on a slow screen everything stands there at once.
- After that every train brings a city. Every 16 seconds the train and the plane leave together, and the next train turns the skyline over as it rolls in, like the split-flap board of a station: columns of three tiles, each a little after its front. The plane follows 1.3 seconds later. Both belong to the city, `src/data/rides.ts`: they run or fly there, and as no railway of the fleet runs in Asia, the trains there are guests. Nothing turns during the opening, and nothing arrives while nobody can see it: not under the game, in a hidden tab or off the screen.
- Between two trains the skyline drifts slowly, and one small thing in it lives. Nothing else moves by itself.
- Ten stations on the strip of land choose a city, the one in view is filled. The skyline then turns over at once, by itself, and the train that stands there stays. Quick presses go straight to the last one. For the keyboard and a screen reader they are one group of ten named choices. Each takes a press 24px wide or more, and 44px high on a phone or tablet.
- A small name board turns with the skyline, letter by letter. It stands left of the stations, on a phone or tablet in the top left corner of the sky. It has no other words and is never larger than the slogan.
- The stations and the board stay where they are while the edge is pulled. The city follows the edge by half, like the plane, so that its best side is in view at every place.
- About is read in this order: the name, the sign, the slogan, the row of fields, and one line at the foot with Email, LinkedIn, GitHub and Google Scholar. Four sizes of type.
- The sign is the only solid shape beside the sky. It runs on to it, its arrow stands where they meet, and by day both are one blue. It leads to Contact. The slogan is all ink, always smaller than the sign.
- The fields on About are Software, Data, AI, Cloud, IoT and, last, Off duty. Their names stand at equal steps in one row. The skills are plain text without logos, a column under the name on a computer, lines under the row on a phone. Every skill is always in the page. In projects and papers a tool or venue shows its logo before the name, from `src/components/names.tsx`.
- Every opening of the page is reported to the owner's service, `src/components/visit.tsx`, with the nickname once one is given in the game. "Privacy" in the footer opens a small sheet that says what is recorded and for how long, `src/components/footer.tsx`. When one changes, change the other, and the `notice` rule with them. The footer itself has only the name and that button. A page that Chrome loads ahead is reported once it is shown. There is no dialog for it: the start of the game says under its button that the nickname is sent.
- If a script fails to load, the page loads itself again once the files are there.
- The ways to find Jack are plain ink words of one size, each with its logo and no tile behind it. Those for work stand at the foot of About. Those for free time, Steam and Discord, stand in About's last field, Off duty, under the logos of the two Cities: Skylines games, each about two lines high. Contact does not repeat them.
- On a wide window every screen fits the window. The lint measures it.
- About shows a skill set: Software, Data, AI, Cloud, IoT, only names of skills on the résumé, strongest first. No sentences about what was built, and no office tools such as Power BI.
- A figure on white is laid on pale sky and shown whole.
- A paper shows its authors' own keywords, then the method, the result if there is one, and the venue.
- After sending, the thanks take the place of the form.
- A plane that leaves runs level, then pulls up, with its nose along the path. On About it rests in its climb at a slope of 0.16, its middle in the middle of the sky's width and at the golden section of the height the city leaves free, the lower one on a window under 780px high, clear of the sun. It keeps to the middle when the edge is pulled, and is smaller where the sky is narrow. On a phone or tablet its middle is at 0.382 of the width, so that the CN Tower on the right is free at the start of a visit.
- Contact opens with "Write to me" and says what to write about.
- There are skylines of ten cities: Toronto, Mississauga, Hamilton, Chicago, Vancouver, Hong Kong, Shanghai, Chongqing, Chengdu, Lanzhou. A visit starts with the CN Tower near the right edge. They are drawn by `scripts/draw_skylines.py`, with one file a city in `scripts/skylines/`.
- One city is one group with one outline, read at a glance like its best known photograph: one highest point, shoulders, and a slope down to both ends. Its buildings stand side by side and overlap. The open sky lies above the group and between one city and the next, never between its buildings. The group takes about two thirds of the picture. Every picture ends in the same low land, so any two join.
- A city is known by three to five landmarks, drawn large and right in the strongest blue, and by its land: river, hills, harbour, lake, mountains. Everything behind them is one quiet mass in a paler blue, with flat tops, hardly any detail and few windows. Never a row of boxes in changing blues. What is far from the group in reality (a bridge, a mountain, an old house on the other bank) leans on it or closes one end. Heights keep the real proportions among the towers of one city, or the proportions seen from the place of its best known view: in Shanghai the Oriental Pearl stands in the very middle and nearest, so it is the tallest. Small things (a bridge, a wheel, the panda on IFS) are larger than life.
- Flat shapes in three blues for depth, with a few pale details. No gradients, blurs, shadows or outlines. By day no window is lit: facades show their floors and a sunlit side, roofs their tiles, mountains their layers and snow. At night the blues are darker and still stand off the sky. Windows are lit unevenly over the whole height of the landmarks, mostly pale and about one in four warm, with lamps on bridges and roofs, a red light on the tallest towers and a few reflections on water. Warm light is only in windows and lamps. The far blue of the night is close to the sky, so a mass that carries many lit windows takes the middle blue at night.
- A picture is under 40 kB, with few paths. About loads the city in view and the next one, for the time of day in use, and the layers of the evening only when it starts. A skyline turns only once the next one is there, for a train at most 2.5 seconds late. A city whose picture fails, or takes longer than 6 seconds, is passed over, and the train that comes is one of the city it brings. If none is there in time, another train of the city in view comes. When the page changes between day and night and the pictures don't follow within 1.5 seconds, the sky and the land go ahead, and the city keeps the pictures it has until its others or the next city come: the sky is never empty. Without scripts Toronto stands there. Projects, Publications and Contact show all ten side by side: they load the time of day in use, and the other once the page has settled. The train stays the brightest and most colourful thing.
- On a computer the skyline of Projects, Publications and Contact has no height in pixels: it takes the room the content leaves. On About it is 48% of the window high, between 240 and 432px, and at full strength (`--city` in `src/components/scene.module.css`): the train leads by its colours. A visit starts with the whole CN Tower over the train. Beside the words of a project or paper it is as high as those words. On Contact it takes all the height under the form, up to half the window (more in a tall, narrow one), and what remains makes the message and the fleet larger. The train before it is lower where the skyline is low. On a phone or tablet it is four fifths of the sky on About, 280px high, faded on white under Projects and Publications, and 248px on Contact, with clear air over the train, under the cards and under the button.
- The form on Contact is light: clear fields with a white line under each, never white boxes, and it lines up with the fleet: the first field with the four tiles, the button with the foot of the fleet.
- Contact has the form on the left and an index of the fleet on the right: four tiles for the places (Canada, US, Asia, Freight), and under them the vehicles of the chosen place only, as large pictures with names: on a computer four columns, one under each tile, and on a phone two. On a computer the heading, the form and the fleet stand side by side in the upper half, and the city has the lower half. The rows of a place share the height, so a short list has more air. A plane's tail stands right over its name. An error stands under the heading, left of the button, and moves nothing. Never the whole fleet at once, and nothing half in view. The visitor picks the one that takes the message. It waits on the line at the bottom and leaves when the message is sent, and a thank-you takes the place of the form. Private jets carry their real model names. The chosen one has a white line around its own shape, never a filled box.
- The timeline is a fifth longer than a wide window. The window follows the trains to today, then the line can be pulled back and forth, and a little way into the years ahead. A train can be tugged and springs back, and a click on the line or a crest sends the train there, with the solid colour of the track always ending at its front, where the crest hops. Work runs on past today, off the page.
- About lists skills from the résumé, not the job or degree, which the next screen shows. A train or plane can be tugged and springs back. A click on the train sends it off with the plane and brings the next city. A click on the plane brings the city's next plane.
- The crest or company logo is the larger mark, and the line drawing beside it is smaller.
- Places are written "City, Province", with no country and no short form. Advisors and managers link to their own pages.

## The game

### Rules

- The purpose is transport: choose an order, compare what three vehicles charge and how long they take, and send one. The title is "Trains & Planes".
- A round is 120 seconds, and one second is one hour. It starts with $1,000. "3, 2, 1" stands over the map first, and the clock runs from the landing of the first order. A vehicle that can't arrive before the end can't be sent, and what arrives in the last moment counts.
- Three orders wait at most, and five vehicles are out at most. Each order comes with its own three vehicles: a slow train, a faster and dearer one, and a plane, dearer still, so there are always prices to compare. When an order lands, one is on time and leaves a profit. When a vehicle leaves with another order, the one that takes its place keeps these rules. Another order, or a vehicle that is still out, never has the same one.
- Any vehicle can take any order. Every vehicle has its own speed and cost. In each group a faster vehicle costs more, and none is both faster and cheaper than another.
- Speeds follow the real order. Planes are close to real cruise speeds, a few km/h apart where the real ones tie. Trains are scaled up from real averages. Money is made up.
- An order's hours fall from the moment it lands, in step with the round clock. It has the time of its trip and ten hours more to choose in, so a cheap train is on time for a quick visitor, and later only a dearer one or the plane. Some orders are urgent and are soon left to the plane. Whether a vehicle is late is settled when it leaves. A late order pays half. Its hours turn red once none of its vehicles can make them, and at 0 the order is gone and another one comes soon. When the bays change by that, a press does nothing for half a second.
- Trains follow the real rail network and planes fly the great circle, both from city to city. No vehicle's picture is turned round to lie along its route: it stays level, and is mirrored when it goes west.
- A round is not saved. The browser keeps only the last nickname and the id of its own score. The service takes no score above $180,000, and neither does the balance. Good rounds end near $26,000, and the best play of a program near $50,000.

### Screens

- The first and the last screen are a wooden board beside the track, with a train and a plane passing. The start has the nickname with "Start", "Play without a name" and the best three. Places nobody has taken stand at $0, or show only their medal when the scores can't be fetched, so the board keeps its shape. A page loaded at `#game`, as after a refresh, shows the game from the first paint, without the résumé before it. Start never waits for the network. Without a name nothing is sent.
- A score is sent only when the visitor presses "Add my score" after the round, beside the words "Your name and city will appear on the leaderboard". Starting a round never sends one. No IP address is stored.
- The end says "Time's up", then the visitor's place once the score is added. It shows the money, what was delivered and the best trip, the best rows and the visitor's own at its place. An added score stays there until the next round. "Play again" starts with the same name.
- The heading of a board takes the focus, so a late Enter presses nothing. A board keeps to the part of a phone's screen that its keyboard leaves, and scrolls there.
- In play only signs and what they lead to lie on the map: the money, the clock, pause and the way back in the corners, and the vehicles that are out in five small bays, except on the smallest phones. The station stands below, with the chosen order on its roof.
- The bays never move and never change their order, so nothing moves under the pointer. What is wrong with a vehicle is written over it: "Late, pays $465", "Too long", "All 5 are out". A price that the money doesn't reach is red, and plain ink on a phone held sideways, where red would be too faint. Nothing is written when all is well.
- The route on the map is that of the vehicle pointed at, or else of the cheapest that is on time. White corners show which.
- A press on a bay sends its vehicle with the chosen order. Dragged, by a mouse or a finger, it can go to any order, and every sign then says what it would charge there. What was picked up is what leaves, at the price shown: while it is held, keys change nothing in the bays.
- Keys: 1, 2 and 3 send, left and right choose the order, P pauses. Escape pauses, and pressed again it leads to the résumé. Held down it only pauses.
- Pause, a hidden tab and the résumé stop the clock and leave the round paused. Orders and vehicles are put away meanwhile, and no new orders come. Continue gives the focus back to the control that had it. A pause during "3, 2, 1" counts again from 3.
- The clock is a round face with the hours beside it, in a column that never changes its width. In the last fifteen hours it is red and the hours blink between white and pale red. A screen reader hears 60, 30 and 15 hours left.
- Bays stand side by side on a wide window and one above another on a tall one, `src/lib/layout.ts`. On a small map the signs say only the money. A narrow phone has a cross for "Résumé".

### Look

- The game is pixel art, in the way of a cosy farm game: wood, paper, brick and stone. Everything is our own drawing. Nothing is copied from another game.
- One art pixel, `--u`, is a whole number of CSS pixels: the largest that leaves the window 640 by 320 art pixels, and never less than 2. Every length in `src/app/game.css` is a whole number of art pixels, so the steps of 4px don't apply there. Nothing is blurred.
- All words are Jersey 10 at 1, 2, 3, 4 or 8 times its smallest sharp size, 9⅓ art pixels.
- Wood is for what can be read or pressed on the map, white paper for what is chosen, green for what sends or starts, grey for what can't be used. The colours are variables, and a frame's plain colour is the middle of its picture.
- The focus shows as a line inside the box. Outside it a frame or the edge of the window would hide it.
- At night the windows of the station and the terminal are lit. The vehicles keep their real colours and their dark outline, and only the navy Gulfstream turns lighter, wherever it is shown.
- Signs drop onto their cities and stand on a post, above the city or under it, where they hide the least. Money that comes in rises from its city.
- Routes are stepped pixels that keep the real bends: sleepers for a railway, a solid line for a flight. Behind a vehicle that is out its way is a thin line, and ahead of it dots.
- A city is a white dot. Only the chosen order's two cities have names, and the goal has a flag. A vehicle or a flag near a side of the map is never cut off.

### Speed

- It must stay fast: the land and tracks are painted once for each window size, and again when night or day falls, from `public/rail/terrain.webp`. Only what has moved by a whole pixel is drawn again. 60 frames a second also with a processor four times slower.
- Nothing of the game is drawn before it is opened. Its code and styles are part of the page. Its pictures and the rail network load when the edge is pulled towards the game or the game opens, never for the résumé alone, and only the pictures of the day or of the night. See `src/lib/load.ts`.

## Drawings

| | Box | Rules |
|---|---|---|
| Trains | 4200×130 | Side view, front at the right edge, wheels at y=109 |
| Planes | 1100×260 | Side view, nose to the right |
| Stamps | 100×100 | Simple line drawings in one colour, a few strokes. One beside each job and school, in `public/art/marks/`, named after the crest file. Never in the game |

- The game shows pixel sprites built from these drawings by `scripts/build_pixel_vehicles.mjs`, one sheet for each size with a vehicle a row, in the order of `src/data/vehicles.ts`. Every train and plane has its real tail.
- The game's boxes, places, goods and signs are drawn by `scripts/draw_game_ui.py`, once by day and once at night (`-n`), except the goods and small marks, which are the same in both. Frames are saved four times as large, so that a browser cuts them in nine without a seam. A new picture needs its name in `src/lib/load.ts`.
- A train ends on a whole car, with clear space at both ends of its picture, because all of it can roll by.
- A skyline is drawn once, by day and at night with what lives in it at rest, and the same script takes it apart. The night comes in four layers that lie over each other and together are the night: `-dark` without lights, `-w1` and `-w2` with the windows in two waves of slanted districts, `-mark` with lamps, beacons, outlines and reflections. What moves by itself has a picture of its own in `live/`, by day and at night, and only a city where it shows at rest has a `-still` picture without it.
- At most one kind of thing moves by itself in a city, small, slow and true: the lift of the CN Tower, an airliner over Mississauga, the wheel at Navy Pier, the SkyTrain, the monorail at Liziba, the panda on IFS, the water wheels of Lanzhou, which the river turns against the clock. Hamilton, Hong Kong and Shanghai have none: a boat would lie behind the train, which covers the lowest 50 units. A thing comes from behind something and goes behind something, and rests where the full picture shows it.
- `src/data/skylines.ts` says where all of it goes and how it moves. The drawing script writes it. The middle of a city's best 660 units, which a computer and a phone show at once, stands in the script beside its name.
- All drawings come from scripts in `scripts/`. Change the script, not the SVG. Only the track strips and the stars, a few squares each, are written by hand.
- Railway and airline vehicles carry their real names and emblems. Private jets, orders and stamps carry none. Transparent background, no `<text>`, ids that start with the file name.
- A black tank car is drawn in dark grey, so that it shows on the paper at night.
- A new vehicle needs a drawing, `speed` and `perKm`.

## Checks

| Tool | Reads | Checks |
|---|---|---|
| ESLint, `eslint.config.mjs` | TypeScript | Code mistakes, class names (4px steps, no shadows, gradients, pills or underlines, colours, text size), "City, Province" |
| Stylelint, `stylelint.config.mjs` | CSS files | Code mistakes, palette, 4px steps, no shadows, gradients or underlines |
| TypeScript | All code | Types |
| Design lint, `scripts/design-lint/page.mjs` | The built site in Chrome, at every size above, by day and at night | Look: type, colours, contrast, alignment, gaps, overlaps, cut-off text, tap sizes, dead bands, order of headings and years |
| | | `wording`: em dashes, worn-out words, "not just X but Y", "from X to Y". Paper titles are left out |
| | | `density`: the first screen's edge goes to full by the keyboard, every word shows there, that page passes the same checks, and it goes back to light |
| | | `skyline`: every city has its picture, by day and at night. `skyline row`: the cities fill the width all the time |
| | | `scene`: on About every city is whole after its train or a press, no tile or layer is left, board and stations agree, and nothing covers a word or a control. `scene moves`: it turns, drifts and stops when it should |
| | | `notice`: "Privacy" in the footer opens, fits the window and names everything that is recorded of a visit |
| | | The game: `game type`, `frame` (a box's plain colour is its picture's), `focus` (a line inside every control), `bays` and `steady` (nothing moves for another order or a pause), `clock` |
| | | Movement and speed: trains and their track, the night switch, nothing shifts when a button's word changes, frames, sizes |

- `npm run lint` runs the first three. `npm run lint:design` runs the last, after `npm run build`.
- Both lints read the palette from `src/app/globals.css`.
- A new rule in the design lint needs a planted fault in `scripts/design-lint/faults.mjs`. `npm run lint:design -- --self-test` plants them all.
