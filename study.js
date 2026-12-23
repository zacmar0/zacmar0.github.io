// Local files can't be uploaded directly to WebGL. Keep the embedded JPEGs
// for file:// and browsers that can't decode the smaller web assets.
let embeddedTextures;
async function loadStudyImage(name, format = 'avif') {
  const image = new Image();
  if (location.protocol !== 'file:') {
    image.src = 'textures/' + name + '.' + format;
    try {
      await image.decode();
      return image;
    } catch {
      // Try the original below.
    }
  }
  embeddedTextures ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'textures.js?v=7';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  await embeddedTextures;
  image.src = studyTextures[name];
  await image.decode();
  return image;
}

// Dimensions in approximate inches. The platen faces +Z, the tabletop is y=0.
function buildStudy(T, scene, images, requestDraw) {
  const half = Math.PI / 2;
  function texture(image) {
    const t = new T.CanvasTexture(image);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  const woodMap = texture(images.wood);
  const mat = (color, roughness = 0.72, metalness = 0, map = null) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, map });
  // Fine grain over broad changes in tone, shared by plaster and upholstery.
  function grain(size, layers) {
    return painted(size, size, (c, w, h) => {
      c.fillStyle = '#ececec';
      c.fillRect(0, 0, w, h);
      const sample = document.createElement('canvas');
      for (const [n, amount] of layers) {
        sample.width = sample.height = n;
        const ctx = sample.getContext('2d');
        const image = ctx.createImageData(n, n);
        for (let i = 0; i < image.data.length; i += 4) {
          const value = Math.random() * 255;
          image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
          image.data[i + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
        c.globalAlpha = amount;
        c.drawImage(sample, 0, 0, w, h);
      }
    });
  }
  const plaster = grain(512, [
    [9, 0.074],
    [39, 0.052],
    [512, 0.12],
  ]);
  const pebbled = grain(512, [
    [7, 0.08],
    [96, 0.12],
    [512, 0.21],
  ]);
  const wood = mat(0xcdb99e, 0.64, 0, woodMap);
  const walnut = mat(0x8d806f, 0.58, 0, woodMap);
  const oak = mat(0x735d43, 0.56, 0, woodMap);
  for (const timber of [wood, walnut, oak]) {
    timber.bumpMap = timber.map;
    timber.bumpScale = 0.028;
  }
  const dark = mat(0x261510);
  const brass = mat(0xc29853, 0.32, 0.75);
  const linen = mat(0xeee3ce);
  const wall = mat(0x9fac92, 0.94, 0, plaster);
  wall.bumpMap = plaster;
  wall.bumpScale = 0.09;
  const windowWall = wall.clone();
  const leather = mat(0x24201e, 0.37, 0, pebbled);
  leather.bumpMap = pebbled;
  leather.bumpScale = 0.052;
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
    const g = r ? new T.RoundedBoxGeometry(w, h, d, r > 1 ? 4 : 2, r) : new T.BoxGeometry(w, h, d);
    // Orient grain along each board. Sample different regions for adjacent boards.
    if (m.map === woodMap && !m.aoMap) {
      const { position, normal, uv } = g.attributes;
      const ox = 0.5 + 0.42 * Math.sin(x * 0.76 + y * 1.67 + z * 2.1);
      const oy = 0.5 + 0.42 * Math.cos(x * 1.23 - y * 0.99 + z * 1.93);
      for (let i = 0; i < position.count; i++) {
        const face = Math.abs(normal.getX(i)) > 0.65;
        const top = Math.abs(normal.getY(i)) > 0.65;
        let u = face ? position.getZ(i) : position.getX(i);
        let v = top ? position.getZ(i) : position.getY(i);
        let a = face ? d : w,
          b = top ? d : h;
        if (b > a) {
          [u, v] = [v, u];
          [a, b] = [b, a];
        }
        const du = Math.min(1, a / 58),
          dv = Math.min(1, b / 28);
        uv.setXY(i, (u / a + 0.5) * du + ox * (1 - du), (v / b + 0.5) * dv + oy * (1 - dv));
      }
    }
    return mesh(g, m, x, y, z, parent);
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
  // Soft contact shadows complement the light coming through the window.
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
  const parquet = mat(0xad937c, 0.57, 0, woodMap);
  // Soft contact along the baseboards and corners.
  function edgeFade(inset, color, background) {
    return painted(256, 256, (c, w, h) => {
      if (background) {
        c.fillStyle = background;
        c.fillRect(0, 0, w, h);
      }
      for (const vertical of [true, false]) {
        const g = c.createLinearGradient(0, 0, vertical ? 0 : w, vertical ? h : 0);
        g.addColorStop(0, color);
        g.addColorStop(inset, '#0000');
        g.addColorStop(1 - inset, '#0000');
        g.addColorStop(1, color);
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
    });
  }
  wall.aoMap = edgeFade(0.098, '#000b', '#fff');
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
    box(windowWall, 71 * s, 24, -95, 32, 106, 2);
    box(walnut, 71 * s, -11, -93.8, 32, 34, 1);
    box(oak, 71 * s, 6, -93, 32, 1, 1);
    box(walnut, 0, 73, s * 92, 173, 4, 5, 0.7);
    box(walnut, 84 * s, 73, 0, 5, 4, 184, 0.7);
  }
  // Return the chair rail along the door wall.
  for (const s of [-1, 1]) {
    box(oak, s * 53, 6, 93, 64, 2, 2, 0.19);
    box(walnut, s * 53, -26, 93, 64, 4, 2, 0.25);
    for (let i = 0; i < 4; i++) box(oak, s * (25 + i * 16), -11, 93, 1.5, 34, 1.5, 0.13);
    box(oak, 85 * s, 8.1, 0, 2.3, 0.52, 191, 0.2);
    box(oak, 84 * s, 70.4, 0, 5.2, 1, 186, 0.31);
    box(oak, 0, 70.4, 92 * s, 172, 1, 5.2, 0.31);
  }
  box(wall, 0, 24, 95, 174, 106, 2);
  box(walnut, 0, -12, 93.7, 174, 34, 1);
  box(windowWall, 0, 64, -95, 112, 26, 2);
  box(walnut, 0, -19, -95, 112, 18, 2);
  box(linen, 0, 77, 0, 174, 2, 192);

  // The door is centered on the wall behind the typist, opposite the window.
  box(dark, 0, 12.5, 92.8, 37, 81, 1);
  box(wood, 0, 12.3, 92, 35.8, 80.4, 1.4, 0.13);
  for (const side of [-1, 1]) {
    box(walnut, side * 19.6, 13.8, 92, 3, 83.6, 3.8, 0.24);
    box(oak, side * 18.5, 13.6, 90, 1.1, 83.2, 1.15, 0.18);
    for (const [y, h] of [
      [-10, 25],
      [18, 20],
      [40, 13],
    ]) {
      box(walnut, side * 8.06, y, 91.25, 13.1, h, 0.44, 0.21);
      box(oak, side * 8.06, y, 90.99, 12.32, h - 0.84, 0.46, 0.2);
      box(wood, side * 8.06, y, 90.81, 11.32, h - 1.86, 0.5, 0.23);
    }
  }
  box(walnut, 0, 54.5, 91.7, 42.3, 3.25, 4, 0.21);
  box(oak, 0, 56.54, 91.32, 44, 1.14, 5, 0.18);
  box(oak, 0, -27.76, 91.64, 36, 0.46, 4.85, 0.15);
  box(brass, 15.65, 7.1, 90.95, 1.69, 6.48, 0.48, 0.23);
  cylinder(brass, 15.65, 8.32, 90, 0.52, 1.72).rotation.x = half;
  mesh(new T.SphereGeometry(1.14, 24, 16), brass, 15.65, 8.32, 88.87);
  cylinder(dark, 15.65, 5.4, 90.66, 0.23, 0.16).rotation.x = half;
  box(dark, 15.65, 5.03, 90.61, 0.2, 0.63, 0.1);
  for (const y of [-19, 12, 43]) cylinder(brass, -17.96, y, 90.89, 0.23, 3.49);

  // Recessed timber window with a deep sill and a modest wooden cross.
  const snow = new T.MeshBasicMaterial();
  plane(snow, 0, 19, -97, 117, 72).castShadow = false;
  const frame = mat(0xa9866b, 0.56, 0, woodMap);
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
  box(frame, 0, 64.65, -93, 0.83, 8.9, 1, 0.12);
  box(frame, 0, 66, -93, 5.3, 0.83, 1, 0.12);
  // Continuous hanging cloth. Pleats widen towards the hem and flatten at the rings.
  const velvet = mat(0x204234, 0.96, 0, plaster);
  velvet.side = T.DoubleSide;
  velvet.vertexColors = true;
  for (const side of [-1, 1]) {
    const drape = new T.PlaneGeometry(1, 1, 150, 32);
    const { position, uv } = drape.attributes;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = 1 - uv.getY(i);
      const a = u * Math.PI * 14 + 0.26 * Math.sin(u * 15 + v * 5) * v;
      const fold = Math.cos(a);
      const x = 54.4 + u * 16.1 + (u - 0.36) * 6 * v * v + 0.23 * Math.sin(4 * v + u * 9);
      const y = 55.58 - v * 82.18 - (1 - v) * 0.44 * fold + v * 0.55 * Math.sin(u * 19);
      const z = -87 + (0.94 + v * 0.78) * fold + 0.25 * Math.sin(2 * a) + 4 * v;
      position.setXYZ(i, x * side, y, z);
      const tone = (0.74 + 0.26 * fold) * (v > 0.956 ? 0.78 : 1);
      colors.push(tone, tone, tone);
    }
    drape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    drape.computeVertexNormals();
    mesh(drape, velvet, 0, 0, 0);
    cylinder(brass, 70 * side, 57, -87, 0.74, 1.46).rotation.z = half;
    mesh(new T.SphereGeometry(1.14, 24, 12), brass, side * 71.28, 57, -87);
    cylinder(brass, side * 52, 56.5, -90.5, 0.24, 7).rotation.x = half;
    cylinder(brass, side * 52, 56.5, -93.6, 1, 0.6).rotation.x = half;
    for (let i = 0; i < 7; i++)
      ring(brass, side * (55.55 + i * 2.3), 56.25, -87, 1.36, 0.102).rotation.set(0, half, 0);
  }
  cylinder(brass, 0, 57, -87, 0.42, 140).rotation.z = half;
  plane(mat(0xffffff, 0.98, 0, texture(images.rug)), 0, floor + 0.09, -52, 81, 57, -half);
  for (const side of [-1, 1])
    for (let i = 0; i < 90; i++) box(linen, side * 41, floor + 0.05, -80 + i * 0.63, 1.4, 0.05, 0.29);

  const floorShade = new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false });
  floorShade.map = edgeFade(0.08, '#100600ec');
  plane(floorShade, 0, floor + 0.03, 0, 171, 186, -half).castShadow = false;
  // Writing desk. Recessed drawers, stepped edge, turned legs and brass pulls.
  // Hairline inlay follows the edge of the writing surface.
  const inlay = mat(0xb88645, 0.49, 0.18);
  for (const s of [-1, 1]) {
    for (const margin of [0.83, 1.02]) {
      box(inlay, 0, 0.004, -5.5 + s * (13 - margin), 54 - 2 * margin, 0.008, 0.064);
      box(inlay, s * (27 - margin), 0.004, -5.5, 0.064, 0.008, 26 - 2 * margin);
    }
  }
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
  shade(-71, -27.85, -45, 28, 57);

  // Stacked stationery with loose top sheets.
  shade(-11.8, 0.013, -0.45, 15, 17);
  // Texture the cut edges in small bundles, then curl the loose sheet above them.
  const cutEdges = painted(128, 128, (c, w, h) => {
    c.fillStyle = '#f7efdb';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      c.fillStyle = 'rgba(100,73,32,' + (0.1 + Math.random() * 0.45) + ')';
      c.fillRect(0, y, w, 1);
    }
  });
  const stock = mat(0xffffff, 0.92, 0, cutEdges);
  for (let i = 0; i < 10; i++) {
    const bundle = box(stock, -11.75, 0.063 + i * 0.126, -0.4, 8.2, 0.126, 10.7);
    bundle.rotation.y = 0.08 + Math.sin(i * 371) * 0.009;
  }
  const blank = mat(0xfffae9, 0.98);
  blank.side = T.DoubleSide;
  for (let i = 0; i < 3; i++) {
    const page = new T.PlaneGeometry(8.2, 10.7, 20, 24);
    const pos = page.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const corner = Math.max(0, (pos.getX(j) - pos.getY(j) - 6) / 3.45);
      pos.setZ(j, (i + 1) * 0.112 * corner * corner);
    }
    page.computeVertexNormals();
    const sheet = mesh(page, blank, -11.75, 1.27 + 0.018 * i, -0.4);
    // The stack casts a single shadow. The thin leaves are below the shadow map resolution.
    sheet.castShadow = false;
    sheet.rotation.set(-half, 0, 0.12 - i * 0.066);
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
  // Brass duplex outlet in the panel between the desk and the bookcase.
  // Face the plate into the room, with a right-angle plug in the lower socket.
  const outlet = new T.Group();
  outlet.position.set(-85.3, floor + 14, -5);
  outlet.rotation.y = half;
  scene.add(outlet);
  const ivory = mat(0xe6d6b8, 0.37);
  const bakelite = mat(0x251914, 0.32);
  const plate = (m, y, z, w, h, d, r) => box(m, 0, y, z, w, h, d, r, outlet);
  plate(dark, 0, 0.04, 2.88, 4.66, 0.12, 0.05);
  plate(brass, 0, 0.15, 2.82, 4.6, 0.21, 0.1);
  const socketY = 0.97;
  for (const y of [-socketY, socketY]) {
    plate(dark, y, 0.25, 1.53, 1.32, 0.15, 0.07);
    plate(ivory, y, 0.33, 1.45, 1.24, 0.33, 0.16);
  }
  for (const side of [-1, 1])
    box(dark, side * 0.25, socketY + 0.13, 0.496, 0.084, side < 0 ? 0.39 : 0.31, 0.022, 0, outlet);
  cylinder(dark, 0, socketY - 0.29, 0.5, 0.11, 0.02, outlet).rotation.x = half;
  cylinder(brass, 0, 0, 0.27, 0.125, 0.06, outlet).rotation.x = half;
  plate(dark, 0, 0.304, 0.19, 0.028, 0.013, 0).rotation.z = 0.45;
  plate(bakelite, -socketY, 0.89, 1.33, 1.26, 0.84, 0.28);
  for (let i = 0; i < 3; i++) plate(bakelite, -socketY - 0.23 + i * 0.23, 1.31, 0.88, 0.072, 0.07, 0.03);
  const boot = new T.Vector3(0, -socketY - 1.37, 0.96);
  cylinder(bakelite, 0, -socketY - 0.94, boot.z, 0.185, 0.91, outlet);
  for (let i = 0; i < 5; i++)
    cylinder(bakelite, 0, -socketY - 0.69 - i * 0.14, boot.z, 0.253 - i * 0.012, 0.075, outlet);
  batch(outlet, [...outlet.children]);

  // One continuous cord from the brass ferrule to the plug's strain relief.
  const end = outlet.localToWorld(boot);
  const radius = 0.118;
  const ground = floor - 0.02 + radius;
  cylinder(brass, lx - 3.52, 0.29, lz, 0.215, 0.38).rotation.z = half;
  const path = new T.CatmullRomCurve3(
    [
      [lx - 3.56, 0.29, lz],
      [-15.15, 0.28, lz],
      [-16.1, radius + 0.012, -11.71],
      [-16.5, radius, -11.57],
      [-17, radius, -11.37],
      [-19, radius, -10.6],
      [-22, radius, -10.8],
      [-25.4, radius, -11.9],
      [-26.24, radius, -11.98],
      [-26.55, radius + 0.01, -12],
      [-26.96, -0.02, -12.01],
      [-27.135, -0.44, -12.02],
      [-27.24, -1.7, -12.05],
      [-27.65, -9, -12.2],
      [-28.4, -19, -12.5],
      [-29.16, -24.9, -12.75],
      [-30.2, -27.15, -12.93],
      [-31.45, ground + 0.036, -13],
      [-31.9, ground, -13],
      [-32.36, ground, -13],
      [-35, ground, -12.9],
      [-46, ground, -10.2],
      [-59, ground, -5.95],
      [-70, ground, -6.45],
      [-77, ground, end.z - 0.18],
      [-78.6, ground, end.z - 0.025],
      [-79.1, ground, end.z],
      [-79.6, ground + 0.026, end.z],
      [-81.5, -27.3, end.z],
      [-83.15, -25.33, end.z],
      [-84, -21.5, end.z],
      [end.x, end.y - 1.65, end.z],
      end.toArray(),
    ].map((p) => new T.Vector3(...p)),
  );
  // Sample the two tight bends accurately even on the long floor run.
  path.arcLengthDivisions = 1200;
  const braid = painted(64, 64, (c, w, h) => {
    c.fillStyle = '#155437';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#38795a';
    c.lineWidth = 4;
    for (let y = -16; y < h; y += 16) {
      c.beginPath();
      for (let x = 0; x <= w; x += 8) c.lineTo(x, y + (x % 16));
      c.stroke();
    }
  });
  braid.wrapS = braid.wrapT = T.RepeatWrapping;
  braid.repeat.set(path.getLength() / 0.66, 1);
  mesh(new T.TubeGeometry(path, 900, radius, 10), mat(0xffffff, 0.75, 0, braid), 0, 0, 0);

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
      cylinder(brass, s * 9.5, -8 + j * 2, 10.19 + j * 0.242, 0.19, 0.28, deskChair).rotation.x = half;
  }

  batch(deskChair, [...deskChair.children]);

  // Upholstered reading chair, turned towards the writing desk.
  const armchair = new T.Group();
  scene.add(armchair);
  armchair.position.set(56, 0, -65);
  armchair.rotation.y = -0.61;
  const rust = mat(0x9f4730, 0.54, 0, pebbled);
  rust.bumpMap = pebbled;
  rust.bumpScale = 0.064;
  const piping = mat(0x56251a, 0.65);
  const cushion = (x, y, z, w, h, d, r, m = rust) => box(m, x, y, z, w, h, d, r, armchair);
  for (const s of [-1, 1]) {
    for (const z of [-11, 11]) {
      cylinder(walnut, s * 12, -25, z, 1.43, 6, armchair);
      cylinder(brass, s * 12, -27.44, z, 1.46, 0.54, armchair);
    }
    cushion(s * 13.3, -9.5, 0, 7.6, 19, 29, 3.75);
    cushion(s * 13.3, -2, 0, 8, 8.6, 32, 3.98);
    cushion(s * 13.65, 1.8, -11.2, 6.8, 18, 11, 3.31).rotation.z = -s * 0.13;
    // Rolled arm fronts with welt cord and inset upholstery nails.
    const end = cylinder(rust, 13.3 * s, -2, 15.14, 3.24, 1.64, armchair);
    end.rotation.x = half;
    mesh(new T.TorusGeometry(3.18, 0.1, 8, 48), piping, 13.3 * s, -2, 15.95, armchair);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const nail = mesh(
        new T.SphereGeometry(0.146, 10, 6),
        brass,
        13.3 * s + 2.83 * Math.cos(a),
        -2 + 2.83 * Math.sin(a),
        15.97,
        armchair,
      );
      nail.scale.z = 0.48;
    }
  }
  cushion(0, -18, 0, 32, 9, 30, 3.8);
  cushion(0, -12, 2, 23, 7, 27, 3.4);
  cushion(0, -4, -12.5, 31, 31, 8, 3.96).rotation.x = -0.12;
  // Recess each button into the padding. Tension creates small radial pleats.
  const pad = new T.BoxGeometry(23, 22, 8, 76, 76, 10);
  const pos = pad.attributes.position;
  const centers = [];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < (row === 1 ? 4 : 3); i++)
      centers.push([(i - (row === 1 ? 1.5 : 1)) * 5.34, 5.4 - row * 5.3]);
  }
  const tones = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const core = new T.Vector3(
      T.MathUtils.clamp(x, -8.3, 8.3),
      T.MathUtils.clamp(y, -7.8, 7.8),
      T.MathUtils.clamp(z, -0.8, 0.8),
    );
    const p = new T.Vector3(x, y, z).sub(core).setLength(3.2).add(core);
    let dent = 0;
    if (z > 0)
      for (const [cx, cy] of centers) {
        const dx = x - cx,
          dy = y - cy;
        const r = Math.hypot(dx, dy);
        if (r < 4.5) {
          const folds = Math.pow(Math.cos(3 * Math.atan2(dy, dx) + 0.2 * r), 10);
          dent += Math.exp(-r * r * 0.48) * 1.32 + folds * 0.38 * Math.exp(-r * r * 0.36);
        }
      }
    const shade = (1 - 0.48 * dent) * (0.61 + 0.39 * Math.min(1, (11.5 - Math.abs(x)) / 3, (11 + y) / 5));
    tones.push(shade, shade, shade);
    pos.setXYZ(i, p.x, p.y, p.z - dent);
  }
  pad.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
  pad.computeVertexNormals();
  const padded = rust.clone();
  padded.vertexColors = true;
  const back = mesh(pad, padded, 0, 0.75, -8, armchair);
  back.rotation.x = -0.18;
  for (const [x, y] of centers) {
    const button = mesh(new T.SphereGeometry(0.4, 16, 8), piping, x, y, 2.98, back);
    button.scale.z = 0.75;
  }
  for (const s of [-1, 1]) {
    curve(
      piping,
      [
        [10.8 * s, -9.4, 10],
        [10 * s, -9, 14],
        [8 * s, -9, 15.15],
        [0, -9, 15.35],
      ],
      0.092,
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
    curve(
      piping,
      [
        [s * 15, -19.8, 13.7],
        [s * 12, -20.6, 14.66],
        [0, -20.6, 14.66],
      ],
      0.11,
      armchair,
    );
  }

  // Woven lumbar cushion with a faded diamond motif.
  const kilim = painted(512, 512, (c, w, h) => {
    c.fillStyle = '#d6b27a';
    c.fillRect(0, 0, w, h);
    for (let row = 0; row <= 8; row++)
      for (let col = -1; col <= 4; col++) {
        c.save();
        c.translate(128 * col + (row % 2) * 64, 64 * row);
        c.rotate(Math.PI / 4);
        for (const [size, color] of [
          [40, '#913d25'],
          [34, '#ecd09a'],
          [28, '#2b5147'],
          [16, '#b66337'],
          [8, '#ffe0a3'],
        ]) {
          c.fillStyle = color;
          c.fillRect(-size, -size, size * 2, size * 2);
        }
        c.restore();
      }
    for (let i = 0; i < w; i += 3) {
      c.fillStyle = '#4622114d';
      c.fillRect(i, 0, 1, h);
      c.fillStyle = '#fff1d759';
      c.fillRect(0, i, w, 1);
    }
  });
  const textile = mat(0xf9e0b0, 0.99, 0, kilim);
  textile.bumpMap = pebbled;
  textile.bumpScale = 0.08;
  const pillow = cushion(-3, -4.2, 0.35, 14, 10.5, 5, 2.36, textile);
  pillow.rotation.set(-0.42, 0.28, 0.17);
  const contact = new T.MeshBasicMaterial({
    map: pool,
    transparent: true,
    depthWrite: false,
    opacity: 0.76,
  });
  const seatShade = mesh(new T.PlaneGeometry(21, 15), contact, -2, -8.45, 0.4, armchair);
  seatShade.rotation.x = -half;
  seatShade.castShadow = false;
  shade(55, -27.8, -65, 53, 47, 0.94);

  // The top two shelves hold the books and brass bookends.
  const shelf = new T.Group();
  scene.add(shelf);
  shelf.position.set(-71, 0, -45);
  shelf.rotation.y = 1.28;
  const bookBox = (m, x, y, z, w, h, d, r) => box(m, x, y, z, w, h, d, r, shelf);
  bookBox(dark, 0, 6, -5, 41, 68, 1);
  for (const s of [-1, 1]) {
    bookBox(walnut, s * 20, 6, 0, 1.4, 68, 12, 0.14);
    bookBox(oak, s * 19.98, 6, 6, 1.84, 68, 1.4, 0.25);
    // Paneled cabinet below the open shelves.
    bookBox(walnut, s * 9.5, -15.2, 5.4, 18.83, 19.9, 1, 0.12);
    bookBox(oak, s * 9.5, -15.2, 5.91, 15.4, 16.5, 0.25, 0.11);
    bookBox(walnut, s * 9.5, -15.2, 6.06, 14.6, 15.7, 0.22, 0.09);
    cylinder(brass, s * 1.7, -10, 6.35, 0.43, 0.77, shelf).rotation.x = half;
  }
  for (const s of [-1, 1]) {
    for (const dx of [-0.51, 0, 0.51]) bookBox(wood, 19.98 * s + dx, 6, 6.69, 0.21, 65, 0.23, 0.1);
    bookBox(wood, 19.98 * s, 36.8, 6.65, 2.12, 1.57, 0.85, 0.15);
    bookBox(oak, 19.98 * s, 35.85, 6.64, 2.31, 0.35, 1, 0.14);
  }
  bookBox(wood, 0, 40, 0, 44, 2.6, 14, 0.46);
  bookBox(wood, 0, -26.9, 0, 43, 2, 13, 0.33);
  // The cabinet back and shelf boards meet in shadow, even in diffuse light.
  const recess = painted(512, 192, (c, w, h) => {
    c.fillStyle = '#f5e4cd';
    c.fillRect(0, 0, w, h);
    for (const vertical of [true, false]) {
      const grad = c.createLinearGradient(0, 0, vertical ? 0 : w, vertical ? h : 0);
      grad.addColorStop(0, '#0d0603e5');
      grad.addColorStop(vertical ? 0.58 : 0.15, '#0d060300');
      grad.addColorStop(0.84, '#0d060300');
      grad.addColorStop(1, '#0d0603b0');
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
    }
  });
  const backing = mat(0x795e4c, 0.9, 0, woodMap);
  backing.aoMap = recess;
  const levels = [];
  for (let row = 5; row >= 2; row--) {
    const y = -25.6 + row * 10.8;
    levels.push(y + 0.46);
    bookBox(walnut, 0, y, 0, 40, 0.92, 12, 0.16);
    bookBox(wood, 0, y, 6, 39, 0.97, 0.5, 0.12);
    bookBox(oak, 0, y - 0.4, 5.92, 39, 0.24, 0.4, 0.1);
    bookBox(backing, 0, y + 5.4, -4.45, 39, 10.7, 0.2);
  }
  bookBox(walnut, 0, 38.54, 0, 43, 1.36, 13.1, 0.23);
  bookBox(oak, 0, 37.88, 5.98, 42, 0.48, 1.15, 0.2);
  shelveBooks({ T, shelf, levels, texture, mat, painted, box, mesh, curve, brass, walnut, requestDraw });

  // Batch static geometry by material.
  function batch(parent, objects) {
    const groups = new Map();
    for (const o of objects) {
      if (!o.castShadow) continue;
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
  batch(
    shelf,
    shelf.children.filter((child) => child.isMesh),
  );

  makeMug({ T, mesh, painted, mat, lathe, cylinder, curve, shade });
  batch(scene, stack);
  batch(
    armchair,
    armchair.children.filter((child) => child.isMesh),
  );
  const sky = new T.HemisphereLight(0xfff9ef, 0x96705a, 1);
  const key = new T.DirectionalLight(0xfff6e6, 1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -105, right: 105, top: 88, bottom: -88, near: 18, far: 350 });
  key.shadow.normalBias = 0.095;
  key.shadow.bias = -0.0001;
  const fill = new T.DirectionalLight(0xffedd5, 0.7);
  fill.position.set(-5, 9, 8);
  const windowLight = new T.PointLight(0xffecd1, 4000, 115, 2);
  windowLight.position.set(0, 32, -68);
  // Soft reflected light on the shaded side of the study.
  const bounce = new T.PointLight(0xffdfb0, 0, 81, 2);
  bounce.position.set(-40, 33, -14);
  scene.add(sky, key, fill, windowLight, bounce);
  const landscapes = {};
  function lighting(day, landscape) {
    bounce.intensity = day ? 1440 : 515;
    landscapes[day] ??= texture(landscape);
    snow.map = landscapes[day];
    scene.environmentIntensity = day ? 0.185 : 0.048;
    sky.color.set(day ? 0xe9f4ff : 0x869ddc);
    sky.intensity = day ? 0.68 : 0.29;
    fill.intensity = day ? 0.72 : 0.26;
    key.position.set(day ? 63 : 51, day ? 74 : 66, -176);
    key.color.set(day ? 0xfff1db : 0x7faaff);
    key.intensity = day ? 2.8 : 0.67;
    windowLight.color.set(day ? 0xe6efff : 0x7c9cff);
    windowLight.intensity = day ? 6300 : 1680;
    glass.emissive.set(day ? 0x000000 : 0xffb866);
    glass.emissiveIntensity = day ? 0 : 1.22;
    lamp.intensity = day ? 0 : 570;
    glow.visible = !day;
  }
  return { lighting, deskChair };
}
