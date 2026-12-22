// Underwood No. 5, open-frame desktop model. Y points up, positive Z faces the typist.
function buildUnderwood(T, feed) {
  const machine = new T.Group();
  const halfPi = Math.PI / 2;
  const finish = (color, roughness = 0.45, metalness = 0.1) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const enamel = finish(0x111316, 0.24, 0.44);
  const brass = finish(0xd8ab5f, 0.31, 0.65);
  const bakelite = finish(0x0c1010, 0.5);
  const rubber = finish(0x101010, 0.86, 0);
  const steel = finish(0x939796, 0.4, 0.8);
  const chrome = finish(0xe1e3dc, 0.2, 0.95);
  const darkMetal = finish(0x383c3b, 0.34, 0.7);
  const cream = finish(0xeae6cd);
  const red = finish(0xcf2418, 0.47);
  const ink = finish(0x221721, 0.8);
  const cache = new Map();

  function part(geometry, material, x, y, z, tilt = 0) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = tilt;
    mesh.castShadow = mesh.receiveShadow = true;
    machine.add(mesh);
    return mesh;
  }

  function box(material, x, y, z, w, h, d, r = 0, tilt = 0) {
    const key = [w, h, d, r].join();
    if (!cache.has(key))
      cache.set(
        key,
        r ? new T.RoundedBoxGeometry(w, h, d, r > 0.1 ? 4 : 2, r) : new T.BoxGeometry(w, h, d),
      );
    return part(cache.get(key), material, x, y, z, tilt);
  }

  function roll(material, x, y, z, r, w, axis = 'x') {
    const mesh = part(new T.CylinderGeometry(r, r, w, r > 0.5 ? 64 : 28), material, x, y, z);
    if (axis === 'x') mesh.rotation.z = halfPi;
    if (axis === 'z') mesh.rotation.x = halfPi;
    return mesh;
  }

  function wire(material, radius, points) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    part(new T.TubeGeometry(curve, 36, radius, 10), material, 0, 0, 0);
  }

  // Canvas decals keep small print crisp without font assets for the machinery.
  function label(x, y, z, w, h, tilt, paint) {
    const c = document.createElement('canvas');
    c.width = Math.min(2048, Math.ceil(w * 190));
    c.height = Math.ceil(h * 190);
    const ctx = c.getContext('2d');
    paint(ctx, c.width, c.height);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const decal = part(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      x,
      y,
      z,
      tilt,
    );
    decal.castShadow = decal.receiveShadow = false;
  }

  function ring(material, x, y, z, r, t) {
    return part(new T.TorusGeometry(r, t, 8, 42), material, x, y, z, halfPi);
  }
  function screw(x, y, z, r = 0.1) {
    roll(steel, x, y, z, r, 0.065, 'z');
    box(rubber, x, y, z + 0.035, r * 1.47, 0.022, 0.009).rotation.z = x * 7;
  }
  function marque(x, y, z, w, h, word) {
    label(x, y, z, w, h, 0, (c, width, height) => {
      c.font = 'bold ' + height * 0.89 + 'px Georgia, "Times New Roman", serif';
      c.fillStyle = '#e7b855';
      c.textAlign = 'center';
      c.shadowColor = '#835625';
      c.shadowOffsetY = 2;
      c.fillText(word, width / 2, height * 0.78, width * 0.95);
    });
  }

  // Japanned cast iron base with open side frames, nickel rods and ruled gold lines.
  box(enamel, 0, 0.58, 0.02, 12.36, 0.55, 12.24, 0.19);
  box(rubber, 0, 0.89, 0, 11.6, 0.12, 11.65);
  box(enamel, 0, 1.03, 5.99, 12.35, 0.93, 0.45, 0.16);
  box(brass, 0, 0.88, 6.219, 11.98, 0.022, 0.01);
  box(brass, 0, 1.36, 6.219, 11.98, 0.022, 0.01);
  marque(0, 1.13, 6.229, 5.3, 0.48, 'U N D E R W O O D');
  for (const side of [-1, 1]) {
    const x = 5.86 * side;
    for (const z of [-5.45, 5.45]) roll(rubber, x * 0.91, 0.19, z, 0.55, 0.38, 'y');
    box(enamel, x, 1.08, 0, 0.66, 0.86, 12.02, 0.16);
    box(enamel, x, 3.45, -5.3, 0.65, 5.25, 1.45, 0.22);
    box(enamel, x, 3.31, 0.12, 0.66, 5.15, 1.29, 0.21, 0.12);
    box(enamel, x, 5.54, -2.68, 0.77, 0.79, 6.81, 0.2);
    box(enamel, x, 2.19, 2.76, 0.62, 0.66, 6.46, 0.17, 0.365);
    box(enamel, x, 2.2, -2.9, 0.36, 0.34, 5.56, 0.1);
    for (const dz of [-4.91, -0.44]) box(brass, x + side * 0.332, 3.54, dz, 0.012, 3.77, 0.028);
    for (const y of [1, 1.24, 5.53])
      box(
        brass,
        x + side * (y > 5 ? 0.389 : 0.334),
        y,
        y > 5 ? -2.66 : 0,
        0.01,
        0.032,
        y > 5 ? 6.39 : 11.38,
      );
    for (const y of [1.12, 3.41, 5.38]) screw(x, y, y === 1.12 ? 6.23 : 0.81, 0.125);
    for (const z of [-4.46, -2.87, -1.12]) {
      roll(steel, x, 3.34, z, 0.072, 4.33, 'y');
      roll(chrome, x, 3.53, z, 0.124, 0.18, 'y');
    }
  }
  for (const y of [1.7, 3.16, 4.73]) roll(steel, 0, y, -5.21, 0.095, 11.4);
  box(enamel, 0, 3.11, -5.68, 11.62, 2.9, 0.33, 0.15);
  box(enamel, 0, 5.09, -2.52, 11.67, 0.53, 6.31, 0.15);
  box(rubber, 0, 5.38, -2.22, 10.12, 0.19, 4.66);
  box(enamel, 0, 4.43, 0.66, 11.86, 1.34, 0.6, 0.17);
  box(enamel, 0, 5.03, 0.55, 11.99, 0.2, 0.86, 0.08);
  for (const y of [3.93, 4.93]) box(brass, 0, y, 0.966, 11.46, 0.029, 0.01);
  marque(0, 4.43, 0.973, 6.03, 1.04, 'Underwood');
  for (const side of [-1, 1]) {
    marque(side * 4.98, 4.435, 0.976, 0.91, 0.68, '5');
    for (const y of [4.32, 4.52]) box(brass, side * 3.83, y, 0.974, 1.07, 0.02, 0.012);
    screw(side * 5.58, 4.45, 0.975);
    box(enamel, side * 5.64, 3.37, 0.74, 0.7, 1.07, 0.59, 0.16);
    // Horizontal ribbon spools, perforated steel flanges and brass hubs.
    const x = side * 4.41;
    roll(ink, x, 5.91, -1.21, 1.06, 0.63, 'y');
    for (const y of [5.57, 6.24]) roll(enamel, x, y, -1.21, 1.25, 0.12, 'y');
    ring(steel, x, 6.3, -1.21, 1.17, 0.035);
    ring(brass, x, 6.32, -1.21, 0.42, 0.027);
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const px = x + 0.795 * Math.cos(angle),
        pz = -1.21 + 0.795 * Math.sin(angle);
      roll(rubber, px, 6.312, pz, 0.223, 0.025, 'y');
      ring(darkMetal, px, 6.32, pz, 0.214, 0.018);
    }
    roll(chrome, x, 6.4, -1.21, 0.228, 0.2, 'y');
    roll(brass, x, 6.55, -1.21, 0.145, 0.12, 'y');
    box(ink, side * 1.88, 6.46, -2.47, 3.65, 0.36, 0.038).rotation.y = -side * 0.17;
    box(red, side * 1.88, 6.275, -2.469, 3.65, 0.15, 0.039).rotation.y = -side * 0.17;
    box(chrome, side * 0.24, 6.58, -2.65, 0.092, 0.86, 0.12, 0.032, -0.13);
    box(steel, side * 0.36, 6.29, -2.55, 0.26, 0.48, 0.16, 0.044);
    box(brass, side * 0.36, 6.61, -2.55, 0.23, 0.077, 0.19);
  }
  // Fan of type bars and their linkages beneath the front casting.
  for (let i = -20.5; i <= 20.5; i++) {
    const a = i * 0.067;
    box(
      steel,
      1.69 * Math.sin(a),
      5.58,
      -2.86 + 1.69 * Math.cos(a),
      0.064,
      0.165,
      2.42,
      0,
      -0.07,
    ).rotation.y = a;
    box(
      chrome,
      2.97 * Math.sin(a),
      5.74,
      -2.86 + 2.97 * Math.cos(a),
      0.116,
      0.26,
      0.38,
      0.025,
    ).rotation.y = a;
    box(steel, i * 0.238, 2.71, -0.06, 0.052, 3.85, 0.11, 0, 0.29);
    roll(chrome, i * 0.238, 3.01, 0.44, 0.065, 0.15, 'z');
  }
  roll(steel, 0, 3.13, 0.43, 0.067, 11.51);
  // Carriage, rubber platen and paper guide.
  box(enamel, 0, 6.12, -4.74, 13.83, 0.58, 2.71, 0.12);
  box(enamel, 0, 7.21, -5.17, 11.12, 2.43, 0.27, 0.11, -0.24);
  box(brass, 0, 8.37, -5.47, 10.94, 0.045, 0.19);
  // Hinged enamel rest, set just behind the plane where the sheet leaves the platen.
  const tangentY = feed.y + feed.radius * Math.sin(feed.tilt);
  const sheetZ = (y) => feed.z + feed.radius * Math.cos(feed.tilt) - (y - tangentY) * Math.tan(feed.tilt);
  const hingeY = 8.17,
    hingeZ = sheetZ(hingeY) - 0.115;
  const crownY = 14.12,
    crownZ = sheetZ(crownY) - 0.115;
  roll(enamel, 0, crownY, crownZ, 0.105, 6.82);
  roll(enamel, 0, hingeY, hingeZ, 0.098, 9.13);
  for (const side of [-1, 1]) {
    const x = side * 4.45;
    box(enamel, x, hingeY, (hingeZ - 5.38) / 2, 0.28, 0.23, hingeZ + 5.5, 0.07);
    roll(steel, x, hingeY, hingeZ, 0.19, 0.32);
    roll(brass, side * 4.63, hingeY, hingeZ, 0.109, 0.055);
    wire(enamel, 0.091, [
      [x, hingeY, hingeZ],
      [x, 8.55, sheetZ(8.55) - 0.115],
      [side * 3.67, 9.43, sheetZ(9.43) - 0.115],
      [side * 3.57, 13.83, sheetZ(13.83) - 0.115],
      [side * 3.34, crownY, crownZ],
    ]);
  }
  roll(rubber, 0, feed.y, feed.z, 0.8, 11.6);
  roll(chrome, 0, 6.89, -3.91, 0.163, 15.14);
  roll(chrome, 0, 6.16, -5.91, 0.106, 14.2);
  const guideY = 7.34,
    guideZ = sheetZ(guideY) + 0.206;
  roll(chrome, 0, guideY, guideZ, 0.04, 11.79);
  box(enamel, 0, 6.84, -2.98, 11.56, 0.45, 0.22, 0.04);
  label(0, 6.85, -2.862, 11.48, 0.37, 0, (c, w, h) => {
    c.fillStyle = '#e4d1a1';
    c.font = '25px Georgia';
    c.textAlign = 'center';
    for (let i = 0; i <= 100; i++) {
      const x = 21 + ((w - 42) * i) / 100;
      c.fillRect(x, 0, 2, i % 5 ? 17 : 31);
      if (i % 5 === 0) c.fillText(i, x, h - 7);
    }
  });
  for (const s of [-1, 1]) {
    roll(steel, s * 5.79, 6.89, -3.91, 0.815, 0.24);
    box(enamel, s * 6.16, 6.71, -4, 0.53, 1.64, 2.31, 0.17);
    roll(steel, s * 6.66, 6.89, -3.91, 0.45, 0.36);
    roll(bakelite, s * 7.18, 6.89, -3.91, 0.664, 0.79);
    roll(chrome, s * 7.581, 6.89, -3.91, 0.54, 0.04);
    roll(enamel, s * 7.629, 6.89, -3.91, 0.48, 0.063);
    for (let i = 0; i < 42; i++) {
      const a = (i * Math.PI) / 21;
      box(
        bakelite,
        s * 7.18,
        6.89 + 0.668 * Math.cos(a),
        -3.91 + 0.668 * Math.sin(a),
        0.75,
        0.048,
        0.042,
        0,
        a,
      );
    }
    box(chrome, s * 5.94, 7.09, -3.45, 0.087, 0.12, 1.13, 0.035, 0.46);
    box(enamel, s * 5.18, 7.64, -4.99, 0.45, 1.58, 0.45, 0.08, -0.32);
    // Nickel paper fingers straddle the margins and hold the feed rollers.
    const fingerX = s * 3.98;
    wire(chrome, 0.055, [
      [s * 4.47, 6.95, -2.94],
      [s * 4.39, guideY, guideZ],
      [fingerX, 7.67, sheetZ(7.67) + 0.074],
      [fingerX, 7.98, sheetZ(7.98) + 0.074],
    ]);
    roll(rubber, fingerX, guideY, guideZ, 0.194, 0.36);
    for (const dx of [-0.19, 0.19]) roll(steel, fingerX + dx, guideY, guideZ, 0.19, 0.06);
    screw(s * 6.16, 6.85, -2.82, 0.147);
  }
  wire(chrome, 0.101, [
    [-6.15, 7.35, -4.3],
    [-6.59, 7.96, -4.06],
    [-7.69, 8.02, -3.27],
    [-7.89, 7.85, -1.37],
  ]);
  box(chrome, -7.93, 7.81, -1.17, 0.51, 0.18, 1.19, 0.087, -0.12).rotation.y = -0.15;
  box(steel, 6.17, 7.83, -4.17, 0.19, 0.98, 0.16, 0.041, -0.37);
  roll(enamel, 6.17, 8.33, -4.39, 0.22, 0.39);
  // Forty-two character keys in four offset banks plus the five function keys.
  const rows = [
    ['BACK 2 3 4 5 6 7 8 9 0 - TAB', '@ # $ % _ & * ( ) ='],
    ['Q W E R T Y U I O P ½', ''],
    ['A S D F G H J K L ; ’ LOCK', ''],
    ['SHIFT Z X C V B N M , . / SHIFT', ''],
  ];
  rows.forEach(([chars, symbols], j) => {
    const keys = chars.split(' '),
      pitch = 0.906;
    const z = 1.55 + j * 1.12,
      y = 3.32 - j * 0.53;
    const xs = keys.map((_, i) => (i - (keys.length - 1) / 2) * pitch + [0, -0.16, 0.08, -0.05][j]);
    xs.forEach((x) => {
      box(darkMetal, x, 1.1 + j * 0.032, z / 2 - 1, 0.071, 0.24, z + 2);
      box(steel, x, (y + 1.06) / 2, z - 0.08, 0.105, y - 1.04, 0.135, 0, 0.09);
      roll(bakelite, x, y - 0.13, z, 0.404, 0.22, 'y');
      roll(cream, x, y - 0.008, z, 0.355, 0.047, 'y');
      ring(chrome, x, y + 0.013, z, 0.374, 0.039);
    });
    label(0, y + 0.021, z, 11.1, 0.72, -halfPi, (c, w, h) => {
      c.fillStyle = '#211b15';
      c.textAlign = 'center';
      keys.forEach((k, i) => {
        const px = w * (0.5 + xs[i] / 11.1);
        const sym = symbols.split(' ')[i - 1];
        c.font = k.length > 1 ? 'bold 28px Arial' : sym ? 'bold 47px Georgia' : 'bold 62px Georgia';
        c.fillText(k, px, sym ? h * 0.85 : h * 0.65);
        if (sym) c.fillText(sym, px, h * 0.431);
      });
    });
  });
  for (const s of [-1, 1]) box(chrome, s * 3.45, 1.33, 5.17, 0.17, 0.49, 1.07, 0, 0.27);
  box(bakelite, 0, 1.49, 5.68, 8.58, 0.36, 0.63, 0.17);

  // Batch static, opaque pieces by finish, including the key stems and spool details.
  const batches = new Map();
  for (const mesh of [...machine.children]) {
    if (mesh.material.transparent) continue;
    mesh.updateMatrix();
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    g.applyMatrix4(mesh.matrix);
    if (!batches.has(mesh.material)) batches.set(mesh.material, []);
    batches.get(mesh.material).push(g);
    machine.remove(mesh);
  }
  for (const [material, geometries] of batches) part(T.mergeGeometries(geometries), material, 0, 0, 0);
  return machine;
}
