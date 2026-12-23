// West Elm Holiday Skier stoneware, E2984. Draw the wrap in cylindrical
// coordinates, with a separate cabin and fir just below the inside rim.
function makeMug({ T, mesh, painted, mat, lathe, cylinder, curve, shade }) {
  const x = 10.38,
    z = -4.58;
  const glaze = mat(0xfcf8ed, 0.25),
    biscuit = mat(0x967451, 0.87);
  shade(x, 0.018, z, 7.5, 6.5, 0.8);
  cylinder(biscuit, x, 0.11, z, 1.6, 0.22);
  curve(
    glaze,
    [
      [x + 2.04, 3.26, z],
      [x + 2.83, 3.17, z],
      [x + 3.22, 2.54, z],
      [x + 3.1, 1.69, z],
      [x + 2.68, 1.24, z],
      [x + 1.98, 1.17, z],
    ],
    0.185,
  );
  lathe(glaze, x, 0, z, [
    [2.19, 3.41],
    [2.18, 3.49],
    [2.13, 3.54],
    [2.08, 3.49],
    [2.07, 3.41],
  ]);
  function art(inside) {
    return painted(2048, 512, (c, w, h) => {
      c.fillStyle = '#fcf8ed';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 4500; i++) {
        c.fillStyle = 'rgba(99,61,20,' + Math.random() * 0.48 + ')';
        c.fillRect(Math.random() * w, Math.random() * h, Math.random() * 2.6, Math.random() * 2);
      }
      function line(color, width, ...pts) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
        c.stroke();
      }
      function shape(color, ...points) {
        line(color, 0.6, ...points);
        c.fillStyle = color;
        c.closePath();
        c.fill();
      }
      function tree(x, y, size) {
        c.save();
        c.translate(x, y);
        c.scale(size, size);
        line('#573c27', 4, 0, 0, 0, -92);
        for (let j = 0; j < 6; j++) {
          const f = 11 + 2.5 * j,
            a = -114 + j * 14;
          shape('#27341c', 0, a, -f, a + 31, -f * 0.4, a + 28, 0, a + 35, f * 0.37, a + 29, f, a + 32);
        }
        for (let j = 0; j < 8; j++) {
          const a = -107 + j * 11;
          for (const s of [-1, 1]) {
            const reach = s * (9 + j * 2.38);
            line('#314121', 2.3, 0, a, reach * 0.58, a + 16, reach, a + 22);
            line('#28321d', 1.8, 0, a, reach * 0.36, a + 14, reach * 0.65, a + 24);
          }
        }
        c.restore();
      }
      function cabin(x, y, col) {
        c.save();
        c.translate(x, y);
        shape(col, -50, 0, -50, -65, -14, -94, 49, -61, 49, 4);
        line('#414137', 7, 18, -75, 18, -103);
        line('#c0dae4', 6, -53, -63, -14, -96, 53, -60);
        c.fillStyle = '#282323';
        c.fillRect(-24, -32, 13, 33);
        c.fillStyle = inside ? '#282323' : '#ffcd67';
        c.fillRect(-5, -68, 21, 23);
        line('#fff5be', 2, -5, -68, 16, -68, 16, -45, -5, -45, -5, -68);
        line('#fff5be', 2, -5, -56, 16, -56);
        line('#fff5be', 2, 5, -68, 5, -45);
        c.restore();
      }
      function skier(x, y, color, a) {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        const ink = '#191c26';
        line('#673635', 2, -24, 22, 25, 22, 30, 19);
        line('#673635', 2, -18, 27, 31, 27, 34, 24);
        line(ink, 2, -23, -8, -32, 17);
        line(ink, 2, 20, -9, 23, 19);
        line('#7f173e', 5, -3, 0, -2, 10, 6, 21);
        line('#7f173e', 5, 3, 0, 8, 10, 14, 24);
        line(color, 5, -24, -8, -13, -3, -5, -12, 6, -11, 13, -5, 22, -8);
        line(color, 14, 0, -15, 0, 3);
        line('#653a21', 4, -3, -22, -20, -30);
        c.fillStyle = ink;
        c.beginPath();
        c.arc(-2, -23, 6, 0, 7);
        c.fill();
        c.restore();
      }
      if (inside) {
        for (const offset of [0, w]) {
          c.save();
          c.translate(offset, 112);
          c.scale(-0.84, 0.74);
          cabin(-24, 0, '#802349');
          tree(43, -3, 1.03);
          c.restore();
        }
        return;
      }
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.strokeStyle = '#c8c0b1';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(975, 26);
      c.bezierCurveTo(1286, 32, 782, 107, 941, 200);
      c.bezierCurveTo(1040, 254, 1433, 223, 1060, 493);
      c.stroke();
      skier(1024, 77, '#182337', -0.33);
      cabin(796, 251, '#872656');
      tree(850, 234, 1.35);
      tree(885, 257, 1.04);
      tree(704, 244, 0.83);
      tree(665, 218, 0.56);
      tree(1252, 188, 1.23);
      tree(1321, 153, 1.14);
      tree(1110, 364, 0.78);
      tree(1056, 418, 0.67);
      cabin(1328, 344, '#b18123');
      tree(1244, 342, 0.89);
      tree(1380, 355, 1.45);
      skier(1117, 431, '#8a2141', 0.26);
      skier(1434, 81, '#345239', -0.38);
      // Leave space for the handle attachments around three quarters of the wrap.
      for (const p of [570, 1760, 268]) {
        tree(p, 215, 1.34);
        tree(p + 38, 244, 1.1);
        tree(p - 32, 233, 0.64);
        skier(p + 123, 324, '#872536', 0.3);
        skier(p - 82, 106, '#142e36', -0.36);
      }
      for (const offset of [0, w]) {
        cabin(offset, 305, '#882657');
        tree(offset + 59, 301, 1.26);
        tree(offset - 67, 309, 0.84);
      }
      for (const dx of [0, 43]) {
        line('#bd9062', 9, 680 + dx, 73, 701 + dx, 78, 710 + dx, 59);
        for (const delta of [0, 17]) line('#bd9062', 2, 681 + dx + delta, 74, 682 + dx + delta, 94);
        line('#bd9062', 2, 710 + dx, 59, 704 + dx, 46, 698 + dx, 44);
      }
      for (const xx of [908, 917]) line('#861349', 5, xx, 473, xx + 14, 408, xx + 20, 404);
      for (const xx of [760, 835]) {
        line('#633a24', 2, xx - 25, 387, xx + 24, 393, xx + 29, 389);
        line('#633a24', 2, xx - 14, 388, xx - 14, 383, xx + 13, 386, xx + 13, 392);
        line('#21212c', 6, xx - 7, 379, xx + 6, 373, xx + 16, 386);
        line('#73213f', 10, xx - 10, 364, xx - 7, 379);
        line('#21212c', 4, xx - 9, 366, xx, 373, xx + 9, 369);
        c.fillStyle = '#21212c';
        c.beginPath();
        c.arc(xx - 11, 355, 6, 0, Math.PI * 2);
        c.fill();
      }
    });
  }
  function wrap(inner, profile) {
    const g = new T.LatheGeometry(
      profile.map((a) => new T.Vector2(...a)),
      96,
    );
    for (let i = 0; i < g.attributes.uv.count; i++) {
      const u = g.attributes.uv.getX(i);
      g.attributes.uv.setXY(i, u, g.attributes.position.getY(i) / 3.51);
    }

    // One continuous glaze. Filtering across the UV join samples the opposite edge.
    const pattern = art(inner);
    pattern.wrapS = T.RepeatWrapping;
    mesh(g, mat(0xffffff, 0.25, 0, pattern), x, 0, z).rotation.y = Math.PI;
  }
  wrap(false, [
    [0, 0.17],
    [1.52, 0.17],
    [1.76, 0.24],
    [1.93, 0.41],
    [2.08, 0.68],
    [2.17, 1.1],
    [2.19, 1.68],
    [2.19, 3.425],
  ]);
  wrap(true, [
    [2.07, 3.425],
    [2.07, 1.65],
    [2, 0.97],
    [1.86, 0.64],
    [1.57, 0.41],
    [0, 0.41],
  ]);

  // A dark infusion under a translucent surface lets the immersed part of the
  // sachet take on the color of the tea. The meniscus climbs the glaze.
  const infusion = painted(256, 256, (c) => {
    const g = c.createRadialGradient(135, 112, 10, 128, 128, 129);
    g.addColorStop(0, '#460315');
    g.addColorStop(0.72, '#860b1e');
    g.addColorStop(0.94, '#be2516');
    g.addColorStop(1, '#690818');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const brew = mat(0xffffff, 0.74, 0, infusion);
  brew.emissiveMap = infusion;
  brew.emissive.set(0x850f08);
  const liquid = lathe(brew, x, 0, z, [
    [2.065, 3.083],
    [2.065, 2.84],
    [1.91, 2.62],
    [0, 2.62],
  ]);
  const { position, uv } = liquid.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / 4.13, 0.5 + position.getZ(i) / 4.13);
  }
  liquid.castShadow = false;
  const tea = mat(0x8b041c, 0.17);
  tea.emissive.set(0x390307);
  tea.transparent = true;
  tea.opacity = 0.55;
  tea.depthWrite = false;
  lathe(tea, x, 0, z, [
    [2.076, 3.16],
    [2.064, 3.117],
    [2.02, 3.086],
    [1.96, 3.08],
    [0, 3.08],
  ]).castShadow = false;

  // A few small bubbles gathered against the inside of the cup.
  const bubble = mat(0x8d2221, 0.09);
  for (const [a, radius] of [
    [-2.34, 0.03],
    [-2.29, 0.05],
    [-2.25, 0.019],
    [-2.22, 0.028],
    [-2.12, 0.016],
    [0.25, 0.026],
    [0.29, 0.04],
  ]) {
    const d = 2.015 - radius;
    const bead = mesh(
      new T.SphereGeometry(radius, 12, 8),
      bubble,
      x + d * Math.cos(a),
      3.083,
      z + d * Math.sin(a),
    );
    bead.scale.y = 0.65;
  }

  // Stained muslin, pinched at the seams and fuller where the fruit collects.
  const muslin = painted(256, 320, (c, w, h) => {
    const wash = c.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#ffebcb');
    wash.addColorStop(0.3, '#e4ac7d');
    wash.addColorStop(1, '#9c4136');
    c.fillStyle = wash;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 3 ? '#66162166' : '#fde7bc52';
      c.fillRect(13 + Math.random() * 220, 52 + Math.random() * 246, 2 + Math.random() * 8, 5);
    }
    c.fillStyle = '#ffecd735';
    for (let i = 0; i < h; i += 4) {
      c.fillRect(i, 0, 1, h);
      c.fillRect(0, i, w, 1);
    }
    c.strokeStyle = '#703b2f90';
    c.lineWidth = 2;
    c.strokeRect(9, 29, w - 18, h - 39);
  });
  const cloth = mat(0xffffff, 0.82, 0, muslin);
  cloth.side = T.DoubleSide;
  for (const side of [-1, 1]) {
    const bag = new T.PlaneGeometry(1, 1, 18, 24);
    const { position, uv } = bag.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = 2 * uv.getX(i) - 1,
        v = uv.getY(i);
      const fold = 1 - 1.7 * Math.max(0, v - 0.77);
      const puff = (1 - u * u) * Math.sin(Math.PI * v);
      position.setXYZ(
        i,
        0.69 * u * fold + 0.35 * (1 - v),
        v * 0.44 + puff * (side * 0.14 + 0.023 * Math.sin(9 * u + 4 * v)),
        1.56 * v,
      );
    }
    bag.computeVertexNormals();
    mesh(bag, cloth, x + 0.21, 2.76, z - 0.45);
  }

  // Cotton cord, from the folded top of the bag over the rolled rim.
  const cotton = mat(0xffecd1, 0.9);
  curve(
    cotton,
    [
      [x + 0.21, 3.18, z + 1.05],
      [x + 0.26, 3.22, z + 1.25],
      [x + 0.38, 3.49, z + 1.92],
      [x + 0.4, 3.56, z + 2.09],
      [x + 0.41, 3.5, z + 2.17],
      [x + 0.42, 3.27, z + 2.19],
      [x + 0.4, 2.19, z + 2.21],
    ],
    0.023,
  );

  const label = painted(320, 360, (c, w, h) => {
    c.fillStyle = '#962237';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff0cc';
    c.fillRect(13, 12, w - 26, 223);
    c.strokeStyle = '#f9d899';
    c.lineWidth = 4;
    c.strokeRect(9, 10, w - 18, h - 20);
    function oval(color, x, y, rx, ry, angle) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
      c.fill();
    }
    oval('#435029', 108, 97, 59, 18, 0.47);
    oval('#566c37', 206, 87, 52, 19, -0.68);
    oval('#768341', 171, 86, 39, 13, -1.29);
    for (const s of [-1, 1]) {
      const cx = 160 + s * 39;
      oval('#a51a24', cx, 155, 34, 45, -s * 0.39);
      oval('#df4225', cx - 6, 150, 25, 35, -s * 0.39);
      oval('#ffac6c', cx - 14, 139, 6, 11, -0.28);
      oval('#472020', cx + s * 17, 197, 13, 6, -s * 0.45);
    }
    c.textAlign = 'center';
    c.fillStyle = '#fff3d5';
    c.font = 'bold 56px Georgia';
    c.fillText('ROSEHIP', 160, 304, 267);
    c.fillStyle = '#6e6552';
    c.fillRect(137, 33, 46, 6);
  });
  const shape = new T.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1, 0);
  shape.lineTo(1, 0.84);
  shape.lineTo(0.84, 1);
  shape.lineTo(0.16, 1);
  shape.lineTo(0, 0.84);
  shape.closePath();
  const card = new T.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: false });
  card.translate(-0.5, -0.5, 0);
  const tag = mesh(card, mat(0xffffff, 0.76, 0, label), x + 0.36, 1.72, z + 2.22);
  tag.scale.y = 1.13;
  tag.rotation.set(-0.055, 0.16, -0.08);
}
