// Dimensions in approximate inches. The platen faces +Z, the tabletop is y=0.
function buildStudy(T, scene, invalidate) {
  const half = Math.PI / 2;
  const loader = new T.TextureLoader();
  const maps = {};
  function texture(name) {
    if (!maps[name]) {
      const t = loader.load(studyTextures[name], () => invalidate());
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      maps[name] = t;
    }
    return maps[name];
  }
  const mat = (color, roughness = 0.72, metalness = 0, map = null) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, map });
  const wood = mat(0xc5b49d, 0.49, 0, texture('wood'));
  const walnut = mat(0x836f65, 0.55, 0, texture('wood'));
  const oak = mat(0x5b3321);
  const dark = mat(0x261510);
  const brass = mat(0xc29853, 0.32, 0.75);
  const linen = mat(0xeee3ce);
  const wall = mat(0x778674);
  const leather = mat(0x181716, 0.41);
  const stack = [];
  const deskChair = new T.Group();
  scene.add(deskChair);
  function mesh(g, m, x, y, z, parent = scene) {
    const obj = new T.Mesh(g, m);
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    if (parent === scene && !m.transparent) stack.push(obj);
    return obj;
  }
  function box(m, x, y, z, w, h, d, r = 0, parent) {
    return mesh(
      r ? new T.RoundedBoxGeometry(w, h, d, r > 1 ? 4 : 2, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
      parent,
    );
  }
  function plane(m, x, y, z, w, h, tilt = 0) {
    const p = mesh(new T.PlaneGeometry(w, h), m, x, y, z);
    p.rotation.x = tilt;
    return p;
  }
  function lathe(m, x, y, z, profile) {
    return mesh(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        72,
      ),
      m,
      x,
      y,
      z,
    );
  }
  function cylinder(m, x, y, z, r, h, parent) {
    return mesh(new T.CylinderGeometry(r, r, h, 32), m, x, y, z, parent);
  }
  function curve(m, points, r, parent) {
    return mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), 40, r, 12),
      m,
      0,
      0,
      0,
      parent,
    );
  }
  function ring(m, x, y, z, r, t) {
    const obj = mesh(new T.TorusGeometry(r, t, 10, 80), m, x, y, z);
    obj.rotation.x = half;
    return obj;
  }
  function painted(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  // Contact shadows supplement the close-range directional shadow map.
  const pool = painted(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, '#000');
    g.addColorStop(0.47, '#000b');
    g.addColorStop(1, '#0000');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function shade(x, y, z, w, d, opacity = 0.65) {
    const m = new T.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, opacity });
    plane(m, x, y, z, w, d, -half).castShadow = false;
  }

  // Paneled room and parquet boards.
  const floor = -28;
  const parquet = mat(0xad937c, 0.57, 0, texture('wood'));
  const floorEdge = mat(0x321d13);
  box(floorEdge, 0, floor - 0.69, 0, 176, 0.9, 192);
  for (let i = 0; i < 32; i++) {
    for (let j = -2; j <= 2; j++) {
      const plank = box(
        (i + j) % 3 ? parquet : walnut,
        48 * j + ((i % 3) - 1) * 15,
        floor - 0.52,
        -93 + i * 6,
        47.94,
        1,
        5.93,
      );
      if (i % 2) plank.rotation.y = Math.PI;
    }
  }
  for (const s of [-1, 1]) {
    box(wall, 87 * s, 24, 0, 1, 106, 192);
    box(walnut, 86 * s, -11, 0, 1.4, 35, 191);
    box(oak, 85.6 * s, 7, 0, 2, 2, 191, 0.25);
    box(walnut, 85.6 * s, -26, 0, 2, 4, 191);
    for (let k = -82; k <= 82; k += 14) box(oak, s * 85.4, -11, k, 1, 34, 1.5);
    box(wall, 71 * s, 24, -95, 32, 106, 2);
    box(walnut, 71 * s, -11, -93.8, 32, 34, 1);
    box(oak, 71 * s, 6, -93, 32, 1, 1);
    box(walnut, 0, 73, s * 92, 173, 4, 5, 0.7);
    box(walnut, 84 * s, 73, 0, 5, 4, 184, 0.7);
  }
  box(wall, 0, 24, 95, 174, 106, 2);
  box(walnut, 0, -12, 93.7, 174, 34, 1);
  box(wall, 0, 64, -95, 112, 26, 2);
  box(walnut, 0, -19, -95, 112, 18, 2);
  box(linen, 0, 77, 0, 174, 2, 192);

  // Recessed timber window with a deep sill and a modest wooden cross.
  const snow = new T.MeshBasicMaterial({ map: texture('day') });
  texture('night');
  plane(snow, 0, 19, -97, 117, 72);
  const frame = mat(0x533225, 0.5);
  // Mouldings sit outside the light opening.
  for (const y of [-23, -20, -14]) box(oak, 0, y, -93, 111, 0.55, 0.9);
  for (let i = -5; i <= 5; i++) box(oak, i * 10, -17, -93, 0.77, 5.5, 0.94);
  for (const s of [-1, 1]) {
    box(frame, 55 * s, 20, -93, 3, 65, 5, 0.24);
    box(oak, 56.7 * s, 20, -91.8, 0.7, 65, 3, 0.18);
    box(frame, 0, 20.5 + 30.7 * s, -93, 112, 2.8, 5, 0.23);
    box(frame, s * 20, 20, -93, 1.35, 61, 2.6, 0.14);
    box(frame, 0, 20 + 15 * s, -93, 109, 0.78, 2.3, 0.13);
  }
  box(wood, 0, -10.9, -91, 116, 1.95, 9, 0.32);
  box(frame, 0, 61, -93, 1, 11, 1, 0.12);
  box(frame, 0, 62.7, -93, 6.4, 1, 1, 0.12);
  const velvet = mat(0x243e38, 1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const fold = box(velvet, side * (56.5 + i * 2.3), 15, -87 + (i % 2) * 1.45, 3.4, 81, 3.5, 1.55);
      fold.rotation.z = 0.023 * side;
    }
    cylinder(brass, 69 * side, 57, -87, 1.2, 1.6).rotation.z = half;
  }
  for (const s of [-1, 1]) cylinder(brass, s * 59, 57, -87, 0.48, 20).rotation.z = half;
  plane(mat(0xffffff, 0.98, 0, texture('rug')), 0, floor + 0.09, -52, 81, 57, -half);
  for (const side of [-1, 1])
    for (let i = 0; i < 90; i++) box(linen, side * 41, floor + 0.05, -80 + i * 0.63, 1.4, 0.05, 0.29);

  // Writing desk. Recessed drawers, stepped edge, turned legs and brass pulls.
  box(wood, 0, -0.76, -5.5, 54, 1.52, 26, 0.45);
  box(walnut, 0, -1.75, -5.5, 53, 0.7, 25.2, 0.21);
  box(wood, 0, -3.65, -5.5, 50.5, 3.7, 23.5, 0.17);
  for (const s of [-1, 1]) {
    box(walnut, 18 * s, -6.5, -5, 13, 9.5, 22, 0.4);
    for (const y of [-4.2, -8.75]) {
      box(wood, 18 * s, y, 6.33, 12.4, 4.2, 0.65, 0.25);
      cylinder(brass, 18 * s, y, 6.9, 0.52, 0.49).rotation.x = half;
    }
    for (const z of [-15, 4])
      lathe(walnut, 23 * s, floor, z, [
        [0, 0],
        [1.2, 0],
        [1.4, 1],
        [0.9, 2],
        [1.15, 9],
        [1.4, 14],
        [1.7, 15],
        [1.5, 17],
        [1.75, 18],
        [1.75, 25],
        [0, 25],
      ]);
  }
  box(wood, 0, -3.74, 6.37, 22.2, 3.28, 0.62, 0.22);
  for (const x of [-6, 6]) cylinder(brass, x, -3.7, 6.9, 0.39, 0.5).rotation.x = half;
  shade(0, 0.015, 0, 16, 12, 0.89);
  shade(0, -27.84, -4, 72, 41);
  shade(21, -27.83, 22, 43, 42);
  shade(-51, -27.85, -36, 60, 37);

  // Stacked stationery with loose top sheets.
  shade(-11.8, 0.013, -0.45, 15, 17);
  for (let i = 0; i < 17; i++) {
    const sheet = box(i % 3 ? linen : mat(0xe5d5b7), -11.75, 0.045 + i * 0.078, -0.4, 8.2, 0.078, 10.7);
    sheet.rotation.y = 0.08 + Math.sin(i * 371) * (i > 13 ? 0.075 : 0.018);
  }

  // Antique brass lamp, turned wood plinth, double-walled opal glass and braided cord.
  const lx = -11.3,
    lz = -11.8;
  shade(lx, 0.02, lz, 11, 10);
  lathe(wood, lx, 0, lz, [
    [0, 0],
    [3.33, 0.02],
    [3.53, 0.18],
    [3.45, 0.5],
    [3.06, 0.69],
    [3.02, 0.9],
    [2.52, 1.22],
    [1.1, 1.37],
    [0, 1.37],
  ]);
  ring(brass, lx, 0.62, lz, 3.2, 0.075);
  lathe(brass, lx, 0, lz, [
    [0, 1.25],
    [1.5, 1.25],
    [1.5, 1.5],
    [0.89, 1.75],
    [0.81, 2.2],
    [0.58, 2.5],
    [0.43, 3],
    [0.43, 8],
    [0.71, 8.4],
    [0.63, 8.83],
    [0.8, 9.2],
    [1.86, 9.62],
    [1.9, 9.97],
    [0, 9.97],
  ]);
  for (const y of [2.55, 3.1, 7.8, 8.1]) ring(brass, lx, y, lz, 0.53, 0.091);
  const glass = mat(0xf6e7c7, 0.29, 0.08);
  glass.side = T.DoubleSide;
  lathe(glass, lx, 0, lz, [
    [1.42, 9.86],
    [2.55, 10],
    [3.27, 10.23],
    [3.79, 10.84],
    [3.76, 11.24],
    [3.36, 11.8],
    [2.84, 12.24],
    [2.1, 12.58],
    [1.1, 12.83],
    [0.12, 12.94],
    [0.12, 12.72],
    [1.08, 12.59],
    [2, 12.38],
    [2.71, 12.06],
    [3.18, 11.68],
    [3.53, 11.2],
    [3.56, 10.9],
    [3.1, 10.47],
    [1.42, 10.07],
    [1.42, 9.86],
  ]);
  ring(brass, lx, 10.13, lz, 3, 0.085);
  lathe(brass, lx, 12.91, lz, [
    [0, 0],
    [0.72, 0],
    [0.67, 0.23],
    [0.21, 0.38],
    [0.36, 0.73],
    [0.16, 0.99],
    [0, 1],
  ]);
  cylinder(brass, lx + 1.48, 8.5, lz, 0.043, 3.34);
  cylinder(brass, lx + 1.48, 6.7, lz, 0.16, 0.42);
  curve(
    mat(0x10462e),
    [
      [-13, 0.26, -12],
      [-15, 0.11, -13],
      [-18, 0.11, -12.4],
      [-20, 0.11, -14.5],
      [-19, 0.11, -17.8],
      [-19.1, -0.55, -19],
      [-20, -11, -20],
      [-21, -27.5, -25],
      [-30, -27.7, -42],
    ],
    0.104,
  );
  const lamp = new T.PointLight(0xffb86f, 0, 75, 2);
  lamp.position.set(lx, 10.76, lz);
  scene.add(lamp);
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: painted(256, 256, (c) => {
        const g = c.createRadialGradient(128, 128, 10, 128, 128, 128);
        g.addColorStop(0, '#ffcf80');
        g.addColorStop(0.35, '#ffae433c');
        g.addColorStop(1, '#ff9d4600');
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
      }),
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.position.set(lx, 11, lz + 1);
  glow.scale.setScalar(22);
  scene.add(glow);

  // Seat facing the desk, on a central swivel.
  const chairPart = (m, x, y, z, w, h, d, r) => box(m, x, y, z, w, h, d, r, deskChair);
  deskChair.position.set(21, 0, 22);
  deskChair.rotation.y = 0.86;
  cylinder(brass, 0, -19, 0, 1.7, 14, deskChair);
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5;
    chairPart(walnut, 5 * Math.sin(a), -25.5, 5 * Math.cos(a), 1.6, 1.7, 12, 0.65).rotation.y = a;
    cylinder(leather, 10 * Math.sin(a), -27, 10 * Math.cos(a), 1, 2, deskChair);
  }
  chairPart(walnut, 0, -12, 0, 22, 1.8, 20, 0.8);
  chairPart(leather, 0, -9.6, 0, 22.5, 4.9, 21, 2.3);
  chairPart(leather, 0, 3, 10, 22, 30, 3, 1.4).rotation.x = 0.12;
  chairPart(leather, 0, 3.6, 8.5, 23, 30, 5.2, 2.5).rotation.x = 0.12;
  for (let i = 0; i < 5; i++)
    chairPart(leather, 0, -6 + i * 5.18, 5.7 + i * 0.61, 21, 5.5, 2.6, 1.24).rotation.x = 0.12;
  for (const s of [-1, 1]) {
    chairPart(walnut, s * 10.9, -5.6, -3, 1.55, 11, 2, 0.59);
    chairPart(leather, s * 11, 0.1, 0.7, 3.2, 2.5, 16, 1.2);
    for (let j = 0; j < 13; j++)
      cylinder(brass, s * 9.5, -8 + j * 2, 10.19 + j * 0.242, 0.22, 0.21, deskChair).rotation.x = half;
  }

  // Upholstered reading chair, turned towards the writing desk.
  const armchair = new T.Group();
  scene.add(armchair);
  armchair.position.set(56, 0, -65);
  armchair.rotation.y = -0.61;
  const fabric = painted(512, 512, (c, w, h) => {
    const data = c.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const v = 185 + Math.random() * 65 + ((i + Math.floor(i / w)) % 2) * 5;
      data.data.set([v, v, v, 255], 4 * i);
    }
    c.putImageData(data, 0, 0);
  });
  const rust = mat(0xb95139, 0.88, 0, fabric);
  rust.bumpMap = fabric;
  rust.bumpScale = 0.075;
  const piping = mat(0x69301c);
  const cushion = (x, y, z, w, h, d, r, m = rust) => box(m, x, y, z, w, h, d, r, armchair);
  for (const s of [-1, 1]) {
    for (const z of [-11, 11]) cylinder(walnut, s * 12, -25, z, 1.45, 6, armchair);
    cushion(s * 13.3, -9.5, 0, 7.6, 19, 29, 3.75);
    cushion(s * 13.3, -2, 0, 8, 8.6, 32, 3.98);
    cushion(s * 13.65, 1.8, -11.2, 6.8, 18, 11, 3.31).rotation.z = -s * 0.13;
  }
  cushion(0, -18, 0, 32, 9, 30, 3.8);
  cushion(0, -12, 2, 23, 7, 27, 3.4);
  cushion(0, -4, -12.5, 31, 31, 8, 3.96).rotation.x = -0.12;
  cushion(0, 0.75, -8, 23, 22, 8, 3.99).rotation.x = -0.18;
  for (const x of [-5, 0, 5])
    for (const y of [1, 6])
      cylinder(piping, x, y, -3.78 - (y - 0.75) * 0.18, 0.48, 0.45, armchair).rotation.x = half;
  for (const s of [-1, 1]) {
    curve(
      piping,
      [
        [10.8 * s, -9.4, 10],
        [10 * s, -9, 14],
        [8 * s, -9, 15.15],
        [0, -9, 15.35],
      ],
      0.105,
      armchair,
    );
    curve(
      piping,
      [
        [s * 11, 8.3, -8.85],
        [s * 9, 10.5, -7.85],
        [s * 6, 11.35, -7.6],
        [0, 11.35, -7.6],
      ],
      0.09,
      armchair,
    );
  }
  const pillow = cushion(-4, -4, 0.5, 13, 12, 5, 2.36, mat(0xd1ac6a, 0.95, 0, fabric));
  pillow.rotation.set(-0.42, 0.28, 0.17);
  shade(55, -27.8, -65, 53, 47, 0.94);

  // Face-out editions arranged on two shelves amid rows of clothbound spines.
  const shelf = new T.Group();
  scene.add(shelf);
  shelf.position.set(-51, 0, -36);
  shelf.rotation.y = 0.72;
  const bookBox = (m, x, y, z, w, h, d, r) => box(m, x, y, z, w, h, d, r, shelf);
  bookBox(dark, 0, 6, -5, 41, 68, 1);
  for (const s of [-1, 1]) {
    bookBox(walnut, s * 20, 6, 0, 1.4, 68, 12, 0.14);
    bookBox(oak, s * 19.98, 6, 6, 1.84, 68, 1.4, 0.25);
  }
  bookBox(wood, 0, 40, 0, 44, 2.6, 14, 0.46);
  bookBox(wood, 0, -26.9, 0, 43, 2, 13, 0.33);
  const cloth = [0x79322e, 0x395955, 0xb58a4d, 0x2a323c, 0xb7aa87, 0x56452e, 0x662c3b].map((c) => mat(c));
  const editions = [
    '9780143107637',
    '9780241655566',
    '9780141199610',
    '9780241265543',
    '9780141441849',
    '9780679731726',
    '9781400077304',
    '9780880641210',
  ];
  for (let row = 0; row < 6; row++) {
    const y = -25.6 + row * 10.8;
    bookBox(walnut, 0, y, 0, 40, 0.92, 12, 0.16);
    bookBox(wood, 0, y, 6, 39, 0.97, 0.5, 0.12);
    const display = row === 3 || row === 4;
    for (let j = 0; j < 30; j++) {
      const x = -18.1 + j * 1.25;
      const h = 7.6 + 1.35 * Math.sin(23 * j + row * 8);
      const z = (display ? -1.4 : 1.38) + Math.sin(j * 3.52 + row) * 0.43;
      const m = cloth[Math.floor(Math.abs(Math.sin(34 * j + row * 23)) * 73) % cloth.length];
      bookBox(m, x, y + 0.45 + h / 2, z, 1.18, h, 5.65, 0.09);
      if (!display) {
        for (const dy of [1, h - 1.1, h - 1.47]) bookBox(brass, x, y + dy, z + 2.84, 1.14, 0.075, 0.04);
        bookBox(dark, x, y + h - 0.75 - 1.72, z + 2.84, 0.92, 1.37, 0.04);
        for (let n = 0; n < 3; n++)
          bookBox(brass, x, y + h - 2.22 - 0.22 * n, z + 2.87, 0.58, 0.048, 0.03);
      }
    }
    if (display)
      for (let i = 0; i < 4; i++) {
        const index = (4 - row) * 4 + i;
        const w = [6, 5.6, 5.92, 5.88, 5.86, 5.84, 5.96, 5.9][index];
        const x = (i - 1.5) * 9.05;
        bookBox(cloth[index % 7], x, y + 4.96, 4, w, 9, 1.8, 0.1);
        const jacket = mat(0xffffff, 0.82, 0, texture(editions[index]));
        jacket.emissive.set(0x686460);
        jacket.emissiveMap = jacket.map;
        mesh(new T.PlaneGeometry(w, 9), jacket, x, y + 4.96, 4.92, shelf);
      }
  }
  // Combine the many small bindings by material so an orbit stays fluid.
  function batch(parent, objects) {
    const groups = new Map();
    for (const o of objects) {
      if (!groups.has(o.material)) groups.set(o.material, []);
      groups.get(o.material).push(o);
    }
    for (const [m, items] of groups) {
      if (items.length < 3) continue;
      const parts = items.map((o) => {
        o.updateMatrix();
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        g.applyMatrix4(o.matrix);
        parent.remove(o);
        return g;
      });
      const combined = new T.Mesh(T.mergeGeometries(parts), m);
      combined.receiveShadow = combined.castShadow = true;
      parent.add(combined);
    }
  }
  batch(shelf, [...shelf.children]);

  makeMug({ T, mesh, painted, mat, lathe, cylinder, curve, shade, texture });
  batch(scene, stack);
  const sky = new T.HemisphereLight(0xfff9ef, 0x96705a, 1);
  const key = new T.DirectionalLight(0xfff6e6, 1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 0.1, far: 98 });
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.00022;
  const fill = new T.DirectionalLight(0xffedd5, 0.7);
  fill.position.set(-5, 9, 8);
  const windowLight = new T.PointLight(0xffecd1, 4000, 115, 2);
  windowLight.position.set(0, 32, -68);
  scene.add(sky, key, fill, windowLight);
  function lighting(day) {
    snow.map = texture(day ? 'day' : 'night');
    scene.environmentIntensity = day ? 0.32 : 0.055;
    sky.color.set(day ? 0xe9f4ff : 0x869ddc);
    sky.intensity = day ? 1.03 : 0.32;
    fill.intensity = day ? 0.8 : 0.24;
    key.position.set(day ? 20 : -28, 38, -31);
    key.color.set(day ? 0xfff1db : 0x7faaff);
    key.intensity = day ? 1.43 : 0.54;
    windowLight.color.set(day ? 0xffefd6 : 0x7c9cff);
    windowLight.intensity = day ? 3900 : 1350;
    glass.emissive.set(day ? 0x000000 : 0xffb866);
    glass.emissiveIntensity = day ? 0 : 1.22;
    lamp.intensity = day ? 0 : 570;
    glow.visible = !day;
    invalidate();
  }
  return { lighting, deskChair };
}
