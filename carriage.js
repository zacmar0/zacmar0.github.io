// One strip of drawings, advanced with a stepped CSS transform. The compositor
// can keep the trot going while the main thread builds the study.
(() => {
  const carriage = document.querySelector('#carriage');
  const frames = 20;
  // The stride covers 150 of the 500 drawing units in 0.8 seconds.
  const width = carriage.getBoundingClientRect().width;
  if (!width) return;
  const speed = width * 0.3 / 0.8;
  carriage.style.setProperty('--cross', (innerWidth + width) / speed + 's');
  carriage.style.setProperty('--offset', -(innerWidth * 0.24 + width / 2) / speed + 's');
  const drawings = `
    <defs>
      <g id="wheel">
        <circle r="42" stroke="currentColor" stroke-width="4" fill="none"/>
        <circle r="39" stroke="currentColor" stroke-width="1" fill="none"/>
        <path d="M0 -40V40 M-40 0H40 M-20 -34.6L20 34.6 M-34.6 -20L34.6 20
          M20 -34.6L-20 34.6 M34.6 -20L-34.6 20" fill="none" stroke="currentColor" stroke-width="2.2"/>
        <circle r="7" stroke="#fbf4e4" stroke-width="1.5"/>
        <circle r="2.5" fill="#fbf4e4"/>
      </g>
      <g id="coach">
        <!-- Folded leather hood, curved body and driver's seat -->
        <path d="M12 105L22 96Q7 36 39 19Q62 6 119 20L124 25L97 27L83 95H116
          L132 118H175L192 89L197 91Q192 122 166 128L133 129L117 115Q57 110 14 112Z"/>
        <path d="M14 111Q53 102 117 112M26 90Q13 13 77 19L112 23M43 28L79 92L68 25M80 93L38 64
          M130 122Q179 133 190 102" stroke="#fbf4e4" fill="none" stroke-width="1.3"/>
        <path d="M80 92L97 26H76Z" fill="#fbf4e4"/>
        <path d="M26 94H135V102H29ZM17 114H127V119H17ZM182 88L189 78H199L204 87L199 98H188Z"/>
        <path d="M191 85H199V93H191Z" fill="#fbf4e4"/>
        <!-- Top hat, coat, boots and gloved hand -->
        <path d="M104 37L101 17Q113 13 126 16L126 35Q143 34 136 39L129 40L130 46L134 51
          L130 52Q131 61 123 59L122 65L138 77L157 78L162 74Q170 72 171 78L167 84
          L137 87L128 84L131 91Q155 89 160 98L170 112L182 115L180 119H160L147 105
          L110 103L94 96L101 68Q104 61 112 59L111 55L105 49L105 41Q87 40 93 37Z"/>
        <path d="M104 35L126 33M112 59L123 64L118 69M108 72Q113 81 131 85M133 80L157 81"
          fill="none" stroke="#fbf4e4" stroke-width="1.4"/>
        <path d="M166 77Q213 8 260 46" fill="none" stroke="currentColor" stroke-width="1.5"/>
      </g>
      <g id="horse">
        <!-- Withers, crest, ears, cheek and muzzle -->
        <path d="M276 103Q259 83 279 66Q291 55 318 63Q349 70 368 61
          Q392 36 411 33L413 17L422 29L431 14L431 31Q445 31 452 43
          L475 64Q486 70 478 78L474 82L464 80L461 76Q447 74 442 66
          Q433 71 421 61L409 91Q404 114 386 114L374 110Q340 124 311 109
          Q302 106 298 114L285 114Z"/>
        <path d="M422 31Q394 26 377 43L387 38L359 52L375 49L351 61L365 60
          L350 66L377 66ZM431 31Q450 28 458 39L448 36L453 42L438 37Z"/>
        <path d="M277 71Q249 53 239 93Q233 114 213 115Q231 121 243 112
          Q238 125 220 129Q248 131 256 104Q263 73 275 83Z"/>
        <g fill="none" stroke="#fbf4e4">
          <path d="M430 33L443 64L462 74M417 39L445 43M456 67L467 57M463 77L471 63
            M387 49Q376 72 405 95M381 55Q369 76 400 101M317 64L323 112M310 63L315 109"
            stroke-width="2.3"/>
          <path d="M284 72Q295 63 306 69M370 69Q346 77 324 70M393 46Q404 37 413 38
            M424 48Q425 61 435 59M405 55L396 75M329 106Q350 113 366 106M471 76L477 75"/>
          <circle cx="460" cy="73" r="4" stroke-width="1.5"/>
          <circle cx="386" cy="81" r="3"/>
        </g>
        <path d="M437 46Q443 42 446 48L441 49ZM470 69Q475 65 476 71Z" fill="#fbf4e4"/>
      </g>
    </defs>`;

  // Ten key poses per leg. Each row gives the knee or hock, fetlock and toe.
  // Feet travel back at road speed during contact, then fold under and reach.
  const fore = [
    [397,136,410,175,422,188], [392,137,395,175,407,188], [385,137,380,175,392,188],
    [379,136,365,175,377,188], [372,132,350,169,362,183], [378,131,346,156,348,171],
    [396,126,360,140,358,155], [411,120,388,150,387,166], [421,121,421,157,429,170],
    [408,129,424,165,439,174],
  ];
  const hind = [
    [290,137,310,175,322,188], [285,138,295,175,307,188], [278,136,280,175,292,188],
    [270,135,265,175,277,188], [260,131,250,169,262,183], [256,126,245,158,248,174],
    [262,126,266,156,265,172], [280,131,290,157,293,171], [294,132,316,157,319,173],
    [300,132,321,167,335,178],
  ];

  function leg(poses, frame, x) {
    const i = Math.floor(frame / 2);
    const next = poses[(i + 1) % poses.length];
    const [k, y, a, b, t, u] = poses[i].map((n, j) => frame % 2 ? (n + next[j]) / 2 : n);
    const thigh = poses === hind ? 17 : 10;
    return `<path d="M${x - thigh} 90 Q${x - thigh} 111 ${k-5} ${y-3}
      L${a-3} ${b-3} q-3 4 0 8 L${t-13} ${u} h14 l-3 -7 L${a+4} ${b}
      L${k+4} ${y+4} Q${x+thigh} 112 ${x+thigh} 90Z"/>`;
  }

  let strip = '';
  for (let i = 0; i < frames; i++) {
    // Diagonal pairs alternate at the trot. Match wheel rotation to the stride
    // with a whole number of spokes per cycle so the loop has no jump.
    const opposite = (i + frames / 2) % frames;
    const rise = Math.round(3 * Math.cos((i - 3) * 4 * Math.PI / frames));
    strip += `<g transform="translate(0 ${i * 200})">
      <ellipse cx="112" cy="189" rx="111" ry="3" opacity=".14"/>
      <ellipse cx="335" cy="189" rx="98" ry="2.6" opacity=".14"/>
      <g fill="#936c4e">${leg(hind, i, 292)}${leg(fore, opposite, 385)}</g>
      <use href="#horse" y="${rise}"/>
      ${leg(hind, opposite, 292)}${leg(fore, i, 385)}
      <g fill="none" stroke="currentColor">
        <path d="M61 144L177 153L201 120L390 ${rise+86}" stroke-width="4"/>
        <path d="M30 115Q53 160 104 118M119 122Q145 149 193 122M61 143L62 117" stroke-width="3"/>
        <path d="M166 77Q283 91 460 ${rise+73} M166 81Q310 101 460 ${rise+73}" stroke-width="1.8"/>
        <path d="M281 ${rise+105}L389 ${rise+86}M277 ${rise+86}L440 ${rise+76}"
          stroke="#fbf4e4" stroke-width="1.2"/>
      </g>
      <use href="#coach" y="${rise/2}"/>
      <use href="#wheel" transform="translate(61 144) rotate(${i * 9.75})"/>
      <use href="#wheel" transform="translate(177 153) scale(.795) rotate(${i * 12})"/>
    </g>`;
  }
  carriage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 ${frames*200}"
    fill="currentColor">${drawings}${strip}</svg>`;
})();
