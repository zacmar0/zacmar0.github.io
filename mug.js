// West Elm Holiday Skier stoneware, E2984. Draw the wrap in cylindrical
// coordinates, with a separate cabin and fir just below the inside rim.
function makeMug({ T, mesh, painted, mat, lathe, cylinder, curve, shade, texture }) {
  const x = 10.38,
    z = -4.58;
  const glaze = mat(0xfff8e9, 0.21),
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
          cabin(offset - 42, 95, '#802349');
          tree(offset + 18, 93, 0.87);
        }
        return;
      }
      c.strokeStyle = '#c8c0b1';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(975, 8);
      c.bezierCurveTo(1286, 31, 782, 107, 941, 200);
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
      skier(1484, 91, '#345239', -0.38);
      for (const p of [570, 1530, 1760, 268]) {
        tree(p, 215, 1.34);
        tree(p + 38, 244, 1.1);
        tree(p - 32, 233, 0.64);
        skier(p + 123, 324, '#872536', 0.3);
        skier(p - 82, 106, '#142e36', -0.36);
      }
      for (const dx of [0, 43]) {
        line('#bd9062', 9, 680 + dx, 73, 701 + dx, 78, 710 + dx, 59);
        for (const delta of [0, 17]) line('#bd9062', 2, 681 + dx + delta, 74, 682 + dx + delta, 94);
        line('#bd9062', 2, 710 + dx, 59, 704 + dx, 46, 698 + dx, 44);
      }
      for (const xx of [908, 917]) line('#861349', 5, xx, 473, xx + 14, 408, xx + 20, 404);
      for (const xx of [760, 835]) {
        line('#633a24', 2, xx - 25, 387, xx + 24, 393, xx + 29, 389);
        line('#21212c', 5, xx + 8, 366, xx - 7, 370, xx - 18, 380);
        line('#73213f', 9, xx + 8, 366, xx - 2, 380);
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

    const m = mat(0xffffff, 0.28, 0, art(inner));
    mesh(g, m, x, 0, z).rotation.y = Math.PI;
    if (inner) return;

    // Project West Elm's photo onto the photographed face only. The back
    // and the area beneath the handle continue in the drawn pattern.
    const front = new T.LatheGeometry(
      profile.slice(1).map(([r, y]) => new T.Vector2(r + 0.004, y)),
      64,
      -1.06,
      2.12,
    );
    const uv = front.attributes.uv,
      pos = front.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      const h = pos.getY(i),
        depth = pos.getZ(i);
      const px = 525 + pos.getX(i) * (155 + h * 3.65);
      const py = 351 + (3.425 - h) * 121 + depth * (75 + 5 * (3.425 - h));
      uv.setXY(i, px / 960, 1 - Math.min(882, py) / 960);
    }
    mesh(front, mat(0xffffff, 0.35, 0, texture('skier')), x, 0, z);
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
}
