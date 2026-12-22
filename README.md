# zacmar0.github.io

Open `index.html` directly or serve this directory with
`python3 -m http.server --bind 127.0.0.1` and visit http://127.0.0.1:8000/.
There is no build step. Edit the contents of `<main>` in `index.html` to change
the text. The paper adjusts to its height. Without WebGL 2 or JavaScript, the
same HTML appears on a plain cream sheet.

## Controls

- Select **View typewriter** to see the whole machine.
- Drag the machine or background to orbit, or use the arrow keys.
- Scroll or pinch to zoom. The + and − keys also work.
- Shift-drag or slide two fingers to pan.
- Select **Read page** or press Escape to return to the front.

## Files

- `olivetti.js` builds the typewriter geometry, materials and lettering.
- `scene.js` generates the paper, projects the HTML and handles the camera.
- `paper.css` uses [1942 Report](https://www.1001fonts.com/1942-report-font.html)
  for headings and [Kingthings Trypewriter 2](https://www.1001fonts.com/kingthings-trypewriter-2-font.html)
  for body text. The font licenses are in their respective directories.
- `vendor/three.min.js` bundles Three.js 0.180.0 with RoomEnvironment,
  RoundedBoxGeometry and mergeGeometries. See `vendor/three-LICENSE.txt`.
