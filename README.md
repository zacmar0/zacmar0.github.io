# zacmar0.github.io

Open `index.html` directly, or serve this directory with
`python3 -m http.server --bind 127.0.0.1` and visit http://127.0.0.1:8000/.
There is no build step. Edit the contents of `<main>` to change the text.
The paper starts at US Letter size and grows if future text needs more space.
Without JavaScript the page remains readable on a cream sheet. If WebGL 2
fails, the page keeps its links and the camera controls use the day and night
stills in `views/`. Orbit and zoom require a working 3D renderer.

## Loading the study

While the study loads, `carriage.js` draws a trotting horse and buggy in
20 poses. CSS cycles through them against `views/road.svg`. Once the fonts,
textures and first valid frame are ready, the door opens onto a wide view
of the study. The camera then takes two steps to the left of the swivel
chair and settles at Home. Click during the entrance to skip to Home.
On longer loads, **Skip to page** appears after four seconds. Reduced motion
keeps the illustration still and skips the door and walk.

`views/door.webp` is a straight-on render of the study wall. Its middle third
is the door, hinged on the right in CSS. To recapture it, use a 2160×1560
orthographic view from (0, 12.5, 75) facing +Z, 108 inches wide and 78 high.

If WebGL is unavailable or the first frame takes over 1.2 seconds to
render, the browser can play a matching clip from `views/entrance/`.
The HTML stays live, so text edits don't require new clips. After changing
the room or `walkPose()`, capture frames 0 through 43 at progress `i / 43`
with the same blank sheet and aspect ratios as the stills below. Encode as
silent H.264 MP4 at 30 fps. A blocked clip falls back to the live camera
when available, or the Home still otherwise.

On the web, only the wood, rug and current landscape load up front from
`textures/`. The book covers load
when the camera gets a close view of the shelves. Opening the site from disk or a
failed image decode uses the original JPEGs in `textures.js`.

If WebGL fails, Home uses a still image with live HTML on the blank sheet.
To refresh these fallback images after changing the room or camera, capture
Home at 1× in both Day and Night. Apply `main, nav { visibility: hidden !important; }`
for the capture so the sheet stays blank and retains its dimensions. Save WebP files in
`views/` with the lighting prefix (`day-` or `night-`) and the corresponding
size name. Use 1920×640 for `wide`, 918×1080 for `square` and 540×1440 for
`portrait`. These aspect ratios match `homeFraming()` in `camera.js` and the
center crop in `study.css`.

## Exploring the study

- **Home** opens on a wide view of the desk and window. Select it again to restore the opening angle.
- **Page** shows the readable homepage with working links. **Esc** returns here.
- **Desk** frames the Underwood No. 5. Drag to orbit or use the arrow keys.
- **Study** pulls back to the window. Drag horizontally to turn around and see the door.
- **Books** frames all four shelves. The King James Bible sits spine out at
  the top right and the three volumes of *The Last Lion* sit together on the
  second shelf. Drag to change the angle.
- Scroll, pinch or use + and − to zoom. Shift-drag or slide two fingers to pan.
- The sun menu offers **Local sun**, **Day** and **Night**. The latter two preview
  the lighting until the next reload.

Local sun uses the timezone's representative coordinates from the public-domain
[IANA zone table](https://data.iana.org/time-zones/tzdb/zone.tab). In an unknown
zone the fallback is 6 am to 6 pm local time. **Use device location** asks for
permission to refine the estimate. The page keeps coordinates only in memory,
and sends them nowhere. This option requires browser support and a secure context.
The [NOAA solar equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF)
give approximate sunrise and sunset, checked every 30 seconds and on tab return.

## Art and models

- `underwood.js` models an [Underwood No. 5](https://collections.museumsvictoria.com.au/items/388645).
  `camera.js` projects the HTML and handles the camera.
- `study.js` builds the room and lighting. The original generated outdoor images
  draw on Gustaf Fjaestad's [Winter Landscape](https://www.sothebys.com/en/auctions/ecatalogue/2013/european-paintings-l13102/lot.81.html)
  and Maxfield Parrish's [North Pasture: Winter](https://www.christies.com/en/lot/lot-6420110).
  The daytime view uses the night scene as its reference to keep the cabin,
  fence and trees in place. The mahogany and Persian rug textures are also generated.
- `mug.js` models the [West Elm Holiday Skier stoneware mug, E2984](https://www.westelm.co.uk/holiday-skiier-mugs-e2984).
  Its continuous hand-drawn wrap is based on [West Elm's product photo](https://www.westelm.co.uk/site/WE/Product%20Images/holiday-skiier-mugs-e2984-202533-0019-st-jude-holiday-skier-stoneware-mug-z.jpg).
  The artwork and dimensions are approximations. The mug holds rosehip tea
  with a muslin bag and an illustrated tag.
- `study.css` uses [1942 Report](https://www.1001fonts.com/1942-report-font.html)
  for headings and [Kingthings Trypewriter 2](https://www.1001fonts.com/kingthings-trypewriter-2-font.html)
  for body text. Font license notices are in their respective directories.
- `vendor/three-study.min.js` bundles Three.js 0.180.0 with RoomEnvironment,
  RoundedBoxGeometry and mergeGeometries. See `vendor/three-LICENSE.txt`.

## Cover artwork

The 25 front covers below are keyed by ISBN in `textures/` and `textures.js`.
JPEGs are embedded as data URLs so WebGL can load them directly from disk.
`books.js` draws the spines and the black and gold King James Bible binding.
Only the outermost front cover in each tightly packed row is visible from the
side. Cover art belongs to its respective owners.

| Title | Author | Edition and cover |
| --- | --- | --- |
| Crime and Punishment | Fyodor Dostoevsky | [9780143107637](https://images.penguinrandomhouse.com/cover/9780143107637) |
| The Brothers Karamazov | Fyodor Dostoevsky | [9780241655566](https://images.penguinrandomhouse.com/cover/9780241655566) |
| Anna Karenina | Leo Tolstoy | [9780141199610](https://images.penguinrandomhouse.com/cover/9780141199610) |
| War and Peace | Leo Tolstoy | [9780241265543](https://images.penguinrandomhouse.com/cover/9780241265543) |
| The Good Soldier | Ford Madox Ford | [9780141441849](https://images.penguinrandomhouse.com/cover/9780141441849) |
| The Remains of the Day | Kazuo Ishiguro | [9780679731726](https://images.penguinrandomhouse.com/cover/9780679731726) |
| Titan | Ron Chernow | [9781400077304](https://images.penguinrandomhouse.com/cover/9781400077304) |
| Architects of Fortune | Elaine S. Hochman | [9780880641210](https://pictures.abebooks.com/isbn/9780880641210-us.jpg) |
| The Last Lion: Visions of Glory | William Manchester | [9780385313483](https://images.penguinrandomhouse.com/cover/9780385313483) |
| The Last Lion: Alone | William Manchester | [9780385313315](https://images.penguinrandomhouse.com/cover/9780385313315) |
| The Last Lion: Defender of the Realm | William Manchester and Paul Reid | [9780345548634](https://images.penguinrandomhouse.com/cover/9780345548634) |
| The Giver | Lois Lowry | [9780544336261](https://pictures.abebooks.com/isbn/9780544336261-us.jpg) |
| Brave New World | Aldous Huxley | [9780060850524](https://pictures.abebooks.com/isbn/9780060850524-us.jpg) |
| A Tale of Two Cities | Charles Dickens | [9780141439600](https://images.penguinrandomhouse.com/cover/9780141439600) |
| 1984 | George Orwell | [9780451524935](https://images.penguinrandomhouse.com/cover/9780451524935) |
| Freedom's Forge | Arthur Herman | [9780812982046](https://images.penguinrandomhouse.com/cover/9780812982046) |
| The Boys in the Boat | Daniel James Brown | [9780143125471](https://images.penguinrandomhouse.com/cover/9780143125471) |
| Mere Christianity | C. S. Lewis | [9780060652920](https://pictures.abebooks.com/isbn/9780060652920-us.jpg) |
| The Great Gatsby | F. Scott Fitzgerald | [9780743273565](https://pictures.abebooks.com/isbn/9780743273565-us.jpg) |
| Fahrenheit 451 | Ray Bradbury | [9781451673319](https://pictures.abebooks.com/isbn/9781451673319-us.jpg) |
| The Book Thief | Markus Zusak | [9780375842207](https://images.penguinrandomhouse.com/cover/9780375842207) |
| When Breath Becomes Air | Paul Kalanithi | [9780812988406](https://images.penguinrandomhouse.com/cover/9780812988406) |
| The Catcher in the Rye | J. D. Salinger | [9780316769488](https://pictures.abebooks.com/isbn/9780316769488-us.jpg) |
| The Stranger | Albert Camus | [9780679720201](https://images.penguinrandomhouse.com/cover/9780679720201) |
| Can't Hurt Me | David Goggins | [9781544512280](https://pictures.abebooks.com/isbn/9781544512280-us.jpg) |
