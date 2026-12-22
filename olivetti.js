// Stationary Lettera 32 model. Y points up, positive Z faces the typist.
function buildOlivetti(T) {
  const machine = new T.Group();
  const halfPi = Math.PI / 2;
  const finish = (color, roughness = 0.45, metalness = 0.1) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const green = finish(0x358f71, 0.48, 0.29);
  const lower = finish(0x21745d, 0.42, 0.26);
  const bakelite = finish(0x0c1010, 0.5);
  const rubber = finish(0x101010, 0.86, 0);
  const steel = finish(0x939796, 0.3, 0.85);
  const chrome = finish(0xe1e3dc, 0.2, 0.95);
  const darkMetal = finish(0x383c3b, 0.34, 0.7);
  const cream = finish(0xeae6cd);
  const red = finish(0xcf2418, 0.47);
  const blue = finish(0x2f65ac);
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
    const mesh = part(new T.CylinderGeometry(r, r, w, r > 0.15 ? 56 : 20), material, x, y, z);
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
    c.width = Math.ceil(w * 220);
    c.height = Math.ceil(h * 220);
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

  // Base pan, rubber feet, key well and tapering side rails.
  box(lower, 0, 0.39, 0, 10.95, 0.65, 8.56, 0.29);
  box(rubber, 0, 0.68, 0, 10.98, 0.1, 8.56, 0.05);
  box(green, 0, 0.84, 0, 11, 0.31, 8.6, 0.15);
  box(rubber, 0, 1.13, 1.83, 10.22, 0.22, 4.12, 0.11, 0.117);
  box(lower, 0, 1.21, -2.1, 10.94, 0.92, 4.25, 0.22);
  box(green, 0, 0.99, 4.03, 10.88, 0.37, 0.55, 0.17);
  for (const s of [-1, 1]) {
    for (const z of [-3.2, 3.2]) roll(rubber, s * 4.55, 0.095, z, 0.35, 0.19, 'y');
    box(green, s * 5.19, 1.08, 1.7, 0.61, 0.68, 4.86, 0.22, 0.112);
    box(green, s * 5.15, 1.55, -1.37, 0.68, 0.77, 3.41, 0.18, 0.11);
    box(green, s * 5.06, 1.79, -3.34, 0.8, 0.72, 1.78, 0.15);
    box(darkMetal, s * 4.93, 2.22, -3.18, 0.32, 0.91, 1.32, 0.1);
  }

  // The type bars fan out under the opening in the ribbon cover.
  box(rubber, 0, 1.62, -1.08, 9.81, 0.45, 3.1, 0.15, 0.1);
  for (let i = -22; i <= 22; i++) {
    const a = i * 0.06;
    const bar = box(
      i % 2 ? steel : darkMetal,
      1.53 * Math.sin(a),
      2.04,
      -2.24 + 1.53 * Math.cos(a),
      0.057,
      0.11,
      1.48,
      0.014,
    );
    bar.rotation.y = a;
    const slug = box(
      steel,
      2.22 * Math.sin(a),
      2.1,
      -2.24 + 2.22 * Math.cos(a),
      0.089,
      0.23,
      0.17,
      0.018,
    );
    slug.rotation.y = a;
  }
  // Profile in the X / rearward plane, with a U-shaped cutout.
  const lid = new T.Shape();
  lid.moveTo(-5.08, -0.27);
  lid.lineTo(5.08, -0.27);
  lid.quadraticCurveTo(5.36, -0.27, 5.36, 0.06);
  lid.lineTo(5.36, 1.89);
  lid.quadraticCurveTo(5.36, 2.1, 5.08, 2.1);
  lid.lineTo(2.66, 2.1);
  lid.bezierCurveTo(2.3, 2.1, 2.03, 0.25, 0, 0.25);
  lid.bezierCurveTo(-2.03, 0.25, -2.3, 2.1, -2.66, 2.1);
  lid.lineTo(-5.08, 2.1);
  lid.quadraticCurveTo(-5.36, 2.1, -5.36, 1.88);
  lid.lineTo(-5.36, 0.06);
  lid.quadraticCurveTo(-5.36, -0.27, -5.08, -0.27);
  part(
    new T.ExtrudeGeometry(lid, {
      depth: 0.25,
      bevelThickness: 0.11,
      bevelSize: 0.105,
      bevelSegments: 5,
      curveSegments: 24,
    }),
    green,
    0,
    1.96,
    0,
    -halfPi + 0.112,
  );
  box(green, 0, 1.94, 0.19, 10.64, 0.56, 0.46, 0.13);
  box(bakelite, 0, 1.65, 0.16, 10.36, 0.065, 0.44, 0.03);

  // Fine enamel on the metal shell breaks up studio reflections.
  const grain = document.createElement('canvas');
  grain.width = grain.height = 256;
  const pixels = grain.getContext('2d');
  const noise = pixels.createImageData(256, 256);
  for (let i = 0; i < noise.data.length; i += 4) {
    const v = 210 + Math.random() * 45;
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = v;
    noise.data[i + 3] = 255;
  }
  pixels.putImageData(noise, 0, 0);
  green.roughnessMap = new T.CanvasTexture(grain);

  // Lettering and selector on the front of the lid.
  box(bakelite, -3.96, 2.03, 0.435, 2.06, 0.36, 0.065, 0.03);
  label(-3.96, 2.03, 0.473, 2.03, 0.36, 0, (c, w, h) => {
    c.fillStyle = '#fffdf4';
    c.font = '900 76px Helvetica, Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('olivetti', w / 2, h * 0.84);
  });
  label(3.9, 2.036, 0.426, 2.35, 0.39, 0, (c, w, h) => {
    c.fillStyle = '#101b16';
    c.font = 'bold italic 65px Helvetica, Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('Lettera 32', w / 2, h * 0.76);
  });
  for (const [i, mat] of [red, cream, blue].entries())
    roll(mat, 4.41, 2.414 + i * 0.034, -0.54 - i * 0.31, 0.08, 0.04, 'y');
  box(bakelite, 4.76, 2.445, -0.84, 0.22, 0.053, 0.94, 0.025, 0.112);
  box(chrome, 4.76, 2.535, -0.65, 0.3, 0.16, 0.24, 0.045, 0.112);

  // Sliding carriage, platen, paper table and metal return lever.
  box(steel, 0, 1.93, -3.59, 10.62, 0.21, 1.24, 0.07);
  box(green, 0, 2.4, -3.91, 9.58, 1.03, 0.26, 0.12, -0.19);
  roll(rubber, 0, 2.52, -3.06, 0.55, 9.68);
  roll(chrome, 0, 2.52, -3.06, 0.14, 12.48);
  roll(steel, 0, 2.23, -4.09, 0.09, 10.15);
  box(green, 0, 2.43, -2.35, 9.84, 0.41, 0.29, 0.082);
  box(bakelite, 0, 2.625, -2.28, 9.38, 0.33, 0.106, 0.035);
  label(0, 2.63, -2.222, 9.25, 0.295, 0, (c, w, h) => {
    c.fillStyle = '#f1efdb';
    c.font = '24px monospace';
    c.textAlign = 'center';
    for (let i = 0; i <= 90; i++) {
      const x = 19 + ((w - 38) * i) / 90;
      c.fillRect(x, 0, 2, i % 5 ? 13 : 28);
      if (i % 5 === 0) c.fillText(i, x, h - 5);
    }
  });
  roll(chrome, 0, 3.025, -2.35, 0.042, 9.61);
  for (const s of [-1, 1]) {
    roll(steel, s * 4.82, 2.52, -3.06, 0.54, 0.21);
    roll(chrome, s * 5.56, 2.52, -3.06, 0.34, 0.23);
    roll(bakelite, s * 5.99, 2.52, -3.06, 0.5, 0.72);
    roll(bakelite, s * 6.36, 2.52, -3.06, 0.462, 0.056);
    roll(darkMetal, s * 6.395, 2.52, -3.06, 0.21, 0.036);
    for (let i = 0; i < 44; i++) {
      const a = (i * Math.PI) / 22;
      box(
        bakelite,
        s * 5.99,
        2.52 + 0.503 * Math.cos(a),
        -3.06 + 0.503 * Math.sin(a),
        0.676,
        0.028,
        0.032,
        0,
        a,
      );
    }
    box(chrome, s * 4.76, 2.78, -2.67, 0.094, 0.16, 1, 0.046, 0.73);
    box(green, s * 5.17, 2.03, -2.38, 0.61, 0.9, 0.63, 0.12);
    roll(rubber, s * 3.17, 3.025, -2.35, 0.168, 0.43);
    for (const dx of [-0.215, 0.215]) roll(chrome, s * 3.17 + dx, 3.025, -2.35, 0.165, 0.05);
    // Ribbon guide posts and bail clamps.
    box(chrome, s * 0.24, 2.57, -2.06, 0.098, 0.71, 0.135, 0.027, -0.2);
    box(steel, s * 0.42, 2.39, -1.94, 0.28, 0.46, 0.25, 0.035);
    box(chrome, s * 4.38, 2.69, -2.15, 0.28, 0.23, 0.13, 0.03);
  }
  roll(chrome, -5.08, 3.08, -3.14, 0.21, 0.21, 'y');
  wire(chrome, 0.085, [
    [-5.08, 3.13, -3.14],
    [-5.26, 3.49, -2.92],
    [-5.93, 3.58, -2.32],
    [-6.42, 3.7, -1.07],
  ]);
  box(chrome, -6.48, 3.72, -0.8, 0.39, 0.132, 1.01, 0.065, 0.092).rotation.y = -0.25;
  box(steel, 4.99, 3.08, -3.17, 0.15, 0.87, 0.14, 0.056, -0.42);
  box(bakelite, 4.99, 3.5, -3.36, 0.27, 0.44, 0.27, 0.095, -0.42);

  // Stepped key banks. Draw all legends of one row on a shared plane.
  const rows = [
    ['! 2 3 4 5 6 7 8 9 0 - = ←', 0.89, 1.733],
    ['↹ Q W E R T Y U I O P ½ +', 1.593, 1.587],
    ['⇪ A S D F G H J K L ; ′ ↵', 2.296, 1.441],
    ['⇧ Z X C V B N M , . / ⇧', 2.999, 1.295],
  ];
  for (const [j, [text, z, y]] of rows.entries()) {
    const keys = text.split(' ');
    const widths = keys.map(
      (k, i) =>
        0.728 +
        (i === 0 ? [0, 0.15, 0.31, 0.57][j] : i === keys.length - 1 ? [0.31, 0.16, 0, 0.47][j] : 0),
    );
    const width = widths.reduce((a, b) => a + b);
    let x = -width / 2;
    const centers = widths.map((w) => {
      x += w;
      return x - w / 2;
    });
    centers.forEach((cx, i) => {
      const w = widths[i];
      const plastic = j === 2 && i === 0 ? red : bakelite;
      box(steel, cx, y - 0.25, z - 0.1, 0.125, 0.35, 0.33, 0.034, -0.24);
      box(plastic, cx, y - 0.065, z, w - 0.055, 0.3, 0.636, 0.11);
      box(plastic, cx, y + 0.05, z, w - 0.108, 0.129, 0.56, 0.063);
    });
    label(0, y + 0.118, z, width, 0.55, -halfPi, (c, w, h) => {
      c.fillStyle = '#fff9e7';
      c.textAlign = 'center';
      c.font = 'bold 56px Helvetica, Arial, sans-serif';
      keys.forEach((k, i) => c.fillText(k, w * (0.5 + centers[i] / width), h * 0.67));
    });
  }
  box(bakelite, 0, 1.232, 3.69, 6.58, 0.28, 0.5, 0.103);
  for (const s of [-1, 1]) box(steel, s * 2.7, 1.08, 3.58, 0.13, 0.24, 0.28);

  // Batch static, opaque pieces by finish, including all 88 knob ridges.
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
