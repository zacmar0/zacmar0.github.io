// The spine illustrations take their palette from each edition's front cover.
// Measurements are in inches. The cover aspect ratio determines the book depth.
function shelveBooks({ T, shelf, levels, texture, mat, painted, box, mesh, curve, brass, walnut, requestDraw }) {
  const rows = [
    [
      [
        '9780143107637',
        'Crime and Punishment',
        'Fyodor Dostoevsky',
        8.2,
        1.65,
        0.667,
        '#e8dfcb',
        '#1c1818',
        '#a61f13',
      ],
      [
        '9780241655566',
        'The Brothers Karamazov',
        'Fyodor Dostoevsky',
        8.6,
        2.05,
        0.622,
        '#eee9da',
        '#161619',
        '#312c25',
      ],
      [
        '9780141199610',
        'Anna Karenina',
        'Leo Tolstoy',
        8.3,
        1.88,
        0.658,
        '#650920',
        '#f9bc9f',
        '#e65582',
      ],
      [
        '9780241265543',
        'War and Peace',
        'Leo Tolstoy',
        8.55,
        2.44,
        0.653,
        '#283439',
        '#efece1',
        '#bec8c0',
      ],
    ],
    [
      [
        '9780141441849',
        'The Good Soldier',
        'Ford Madox Ford',
        7.7,
        0.85,
        0.651,
        '#101717',
        '#f6ebd3',
        '#d6924a',
      ],
      [
        '9780679731726',
        'The Remains of the Day',
        'Kazuo Ishiguro',
        7.9,
        0.91,
        0.649,
        '#f5efdf',
        '#252017',
        '#645535',
      ],
      ['9781400077304', 'Titan', 'Ron Chernow', 9.1, 1.83, 0.662, '#264339', '#c8dcc5', '#e7d4a0'],
      [
        '9780880641210',
        'Architects of Fortune',
        'Elaine S. Hochman',
        8.87,
        1.36,
        0.656,
        '#b29a79',
        '#241713',
        '#8d1514',
      ],
      [
        '9780385313483',
        'The Last Lion: Visions of Glory',
        'William Manchester',
        8.125,
        1.92,
        0.66,
        '#573623',
        '#fff6df',
        '#edc587',
        'I',
      ],
      [
        '9780385313315',
        'The Last Lion: Alone',
        'William Manchester',
        8.125,
        1.68,
        0.662,
        '#243354',
        '#f5f4ef',
        '#edc587',
        'II',
      ],
      [
        '9780345548634',
        'The Last Lion: Defender of the Realm',
        'William Manchester & Paul Reid',
        8.125,
        2.2,
        0.631,
        '#212127',
        '#fff9ee',
        '#edc587',
        'III',
      ],
    ],
  ];
  function spineArt(title, author, base, ink, accent, thickness, height, numeral) {
    return painted(Math.round((1280 * thickness) / height), 1280, (c, w, h) => {
      c.fillStyle = base;
      c.fillRect(0, 0, w, h);
      c.fillStyle = accent;
      for (const end of [0, h]) {
        c.save();
        c.translate(w / 2, end);
        if (end) c.rotate(Math.PI);
        if (title === 'The Brothers Karamazov') {
          for (let i = -1; i < 8; i++) {
            c.fillRect(-w / 2, i * 20, w, 9);
          }
        } else {
          c.fillRect(-w / 2, 30, w, 6);
          c.fillRect(-w / 2, 43, w, 2);
          if (numeral && !end) {
            c.textAlign = 'center';
            c.font = 'bold 70px Georgia';
            c.fillText(numeral, 0, 132);
          } else {
            c.translate(0, 103);
            c.rotate(Math.PI / 4);
            c.strokeStyle = accent;
            c.lineWidth = 3;
            c.strokeRect(-19, -19, 38, 38);
            c.fillRect(-8, -8, 16, 16);
          }
        }
        c.restore();
      }
      c.save();
      c.translate(w / 2, 0);
      c.rotate(Math.PI / 2);
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.fillStyle = accent;
      c.font = 'bold ' + Math.min(48, w * 0.32) + 'px Georgia';
      const authors = author.toUpperCase().split(' & ');
      authors.forEach((name, i) => c.fillText(name, 350, (i - (authors.length - 1) / 2) * 58, 343));
      c.fillRect(566, -w * 0.3, 3, w * 0.6);
      c.fillStyle = ink;
      if (numeral) {
        const [series, subtitle] = title.split(': ');
        c.font = 'bold 76px Georgia';
        c.fillText(series.toUpperCase(), 854, -37, 516);
        c.fillStyle = accent;
        c.font = 'bold 55px Georgia';
        c.fillText(subtitle, 854, 43, 530);
      } else {
        c.font = 'bold ' + Math.min(title === 'Titan' ? 132 : 86, w * 0.52) + 'px Georgia';
        c.fillText(title === 'Titan' ? 'T I T A N' : title, 849, 0, 505);
      }
      c.restore();
      // Worn hinges, a little foxing and the shadow beneath the shelf above.
      const pixels = c.getImageData(0, 0, w, h);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const grain = (Math.random() - 0.5) * 26;
        for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
      }
      c.putImageData(pixels, 0, 0);
      for (const vertical of [false, true]) {
        const fade = c.createLinearGradient(0, 0, vertical ? 0 : w, vertical ? h : 0);
        const inset = vertical ? 0.08 : 0.115;
        fade.addColorStop(0, '#100800c0');
        fade.addColorStop(inset, '#33150000');
        fade.addColorStop(1 - inset, '#33150000');
        fade.addColorStop(1, '#100800c0');
        c.fillStyle = fade;
        c.fillRect(0, 0, w, h);
      }
    });
  }

  const pages = painted(512, 128, (c, w, h) => {
    c.fillStyle = '#dfcfb4';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x++) {
      c.fillStyle = 'rgba(74,47,21,' + Math.random() * 0.22 + ')';
      c.fillRect(x, 0, 1, h);
    }
  });
  const pageBlock = mat(0xffffff, 0.91, 0, pages);
  rows.forEach((row, i) => {
    const base = levels[i],
      front = 4.95;
    let edge = -19;
    for (const [isbn, title, author, h, t, ratio, color, ink, accent, numeral] of row) {
      const depth = h * ratio;
      const volume = new T.Group();
      volume.name = title;
      volume.position.set(edge + t / 2, base, front);
      shelf.add(volume);
      edge += t + 0.035;
      const cloth = mat(color, 0.73);
      box(pageBlock, 0, h / 2, -depth / 2, t - 0.12, h - 0.16, depth - 0.19, 0.04, volume);
      for (const side of [-1, 1])
        box(cloth, side * (t / 2 - 0.035), h / 2, -depth / 2 - 0.05, 0.07, h, depth - 0.1, 0.03, volume);
      const jacket = mat(color, 0.68);
      const cover = mesh(
        new T.PlaneGeometry(depth - 0.1, h),
        jacket,
        t / 2 + 0.004,
        h / 2,
        -depth / 2 - 0.05,
        volume,
      );
      cover.rotation.y = Math.PI / 2;
      // Start a cover download only once the camera can see its shelf.
      cover.onBeforeRender = () => {
        cover.onBeforeRender = () => {};
        loadStudyImage(isbn, 'webp')
          .then((image) => {
            jacket.color.set(0xffffff);
            jacket.map = texture(image);
            jacket.needsUpdate = true;
            requestDraw();
          })
          .catch((error) => console.warn('Using cloth cover', isbn, error));
      };
      // A shallow arc rolls over into the boards on both sides.
      const binding = new T.PlaneGeometry(t, h, 32, 1);
      const pos = binding.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const u = (2 * pos.getX(j)) / t;
        pos.setZ(j, -0.145 * (1 - Math.sqrt(Math.max(0, 1 - u * u))));
      }
      binding.computeVertexNormals();
      const spine = mat(0xffffff, 0.65, 0, spineArt(title, author, color, ink, accent, t, h, numeral));
      mesh(binding, spine, 0, h / 2, 0, volume);
    }
    // Darken the shelf under the row, fading into the exposed wood at the lip.
    const width = edge + 19 + 3;
    const footprint = painted(256, 128, (c, w, h) => {
      c.fillStyle = '#130800bb';
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-in';
      for (const vertical of [false, true]) {
        const gradient = c.createLinearGradient(0, 0, vertical ? 0 : w, vertical ? h : 0);
        gradient.addColorStop(0, '#000');
        gradient.addColorStop(vertical ? 0.78 : 0.84, '#000');
        gradient.addColorStop(1, '#0000');
        c.fillStyle = gradient;
        c.fillRect(0, 0, w, h);
      }
    });
    const shade = new T.MeshBasicMaterial({ map: footprint, transparent: true, depthWrite: false });
    const contact = mesh(
      new T.PlaneGeometry(width + 1.6, 10.05),
      shade,
      -19 + (width + 1.6) / 2,
      base + 0.012,
      0.76,
      shelf,
    );
    contact.rotation.x = -Math.PI / 2;
    contact.castShadow = false;
    // Quarter-circle brass stays on a mahogany plinth at the open end.
    box(walnut, edge + 1.46, base + 0.18, 2.35, 2.91, 0.36, 4.68, 0.11, shelf);
    box(brass, edge + 0.1, base + 2.83, 2.35, 0.17, 5.48, 4.44, 0.08, shelf);
    for (const z of [0.55, 4.15]) {
      curve(
        brass,
        [
          [edge + 0.14, base + 4.8, z],
          [edge + 0.44, base + 2.49, z],
          [edge + 1.1, base + 1.14, z],
          [edge + 2.66, base + 0.4, z],
        ],
        0.092,
        shelf,
      );
    }
  });
}
