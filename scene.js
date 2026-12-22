(() => {
  const T = window.THREE;
  const canvas = document.querySelector('canvas');
  const page = document.querySelector('main');
  const button = document.querySelector('button');
  const body = document.body;
  if (!T || !canvas.getContext('webgl2', { antialias: true })) return;

  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 140);
  const studio = new T.RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio).texture;
  scene.environmentIntensity = 0.39;
  pmrem.dispose();
  studio.dispose();

  const light = new T.DirectionalLight(0xfff3df, 1.78);
  light.position.set(-7, 10, 6);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.1, far: 36 });
  light.shadow.normalBias = 0.014;
  light.shadow.bias = -0.00018;
  const rim = new T.PointLight(0xd1f1ff, 56);
  rim.position.set(6, 6, -4);
  scene.add(light, rim, new T.HemisphereLight(0xfff9ef, 0x544b43, 0.26), buildOlivetti(T));

  // The paper and the live HTML share an orthographic projection. The rear
  // remains blank and the deckled perimeter is part of the sheet's texture.
  const paperWidth = 8.4,
    tilt = 0.34;
  const origin = new T.Vector3(0, 2.57, -2.36);
  const up = new T.Vector3(0, Math.cos(tilt), -Math.sin(tilt));
  const normal = new T.Vector3(0, Math.sin(tilt), Math.cos(tilt));
  const paper = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      alphaTest: 0.5,
    }),
  );
  paper.rotation.x = -tilt;
  scene.add(paper);

  function stationery(ratio) {
    const sheet = document.createElement('canvas');
    const w = (sheet.width = 1536);
    const h = (sheet.height = Math.min(4096, Math.round(w * ratio)));
    const ctx = sheet.getContext('2d');
    const img = ctx.createImageData(w, h);
    let seed = 8231;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // Combine torn fibres and larger undulations. Keep edges stable on resize.
    function edge(n) {
      const a = new Float32Array(n);
      let noise = 0;
      for (let i = 0; i < n; i++) {
        noise = noise * 0.94 + (random() - 0.5) * 2.2;
        a[i] = Math.max(0, 6 + Math.sin(i * 0.036) * 1.25 + noise + random() * 4);
      }
      return a;
    }
    const left = edge(h),
      right = edge(h),
      top = edge(w),
      bottom = edge(w);
    for (let y = 0; y < h; y++) {
      const fade = 85 * Math.exp((y - h) / 78) + (2 * y) / h;
      for (let x = 0; x < w; x++) {
        const distance = Math.min(x - left[y], w - x - right[y], y - top[x], h - y - bottom[x]);
        const i = (y * w + x) * 4;
        const tone =
          (random() + random() - 1) * 11 -
          fade -
          7 * Math.exp(-distance / 8) +
          1.5 * Math.sin(x * 0.011 + y * 0.003) -
          (2 * x) / w;
        img.data[i] = 253 + tone;
        img.data[i + 1] = 250 + tone;
        img.data[i + 2] = 239 + tone;
        img.data[i + 3] = distance > 0 ? 255 : 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    const texture = new T.CanvasTexture(sheet);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  const current = { yaw: 0, pitch: tilt, zoom: 1, x: 0, y: 0, z: 0 };
  const goal = { ...current };
  let width,
    height,
    paperHeight,
    reading,
    overview,
    exploring = false,
    frame = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = T.MathUtils.clamp;
  body.classList.add('live');

  function layout() {
    if (!body.classList.contains('live')) return;
    width = innerWidth;
    height = innerHeight;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(width, height);
    const h = (paperWidth * page.offsetHeight) / page.offsetWidth;
    if (paperHeight !== h) {
      paperHeight = h;
      paper.scale.set(paperWidth, h, 1);
      paper.position.copy(origin).addScaledVector(up, h / 2);
      paper.material.map?.dispose();
      paper.material.map = stationery(h / paperWidth);
      paper.material.needsUpdate = true;
    }
    const scale = Math.min((width * 0.956) / paperWidth, (height * 0.72) / h);
    const margin = Math.min((height - (h + 4.5) * scale) * 0.45, height * 0.14);
    const top = Math.max(0.035 * height, margin);
    const focus = paper.position.clone().addScaledVector(up, (top - height / 2) / scale + h / 2);
    reading = { focus, scale };
    const center = origin.clone().addScaledVector(up, h / 2);
    center.z = -0.95;
    center.y = (origin.y + h * up.y) / 2;
    overview = { focus: center, scale: Math.min(width / 16.4, height / (center.y * 2 + 7.4)) };
    renderer.shadowMap.needsUpdate = true;
    reset(exploring, true);
  }

  // Project three paper corners to get the exact CSS affine transform.
  function draw() {
    const { yaw, pitch, zoom, x, y } = current;
    const forward = new T.Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    );
    const target = new T.Vector3(x, y, current.z);
    camera.position.copy(target).addScaledVector(forward, 60);
    camera.lookAt(target);
    camera.left = -(camera.right = width / zoom / 2);
    camera.bottom = -(camera.top = height / zoom / 2);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.render(scene, camera);

    const point = (p) => {
      const q = p.project(camera);
      return { x: ((1 + q.x) * width) / 2, y: ((1 - q.y) * height) / 2 };
    };
    const corner = origin.clone().addScaledVector(up, paperHeight);
    corner.x = -paperWidth / 2;
    const a = point(corner.clone());
    const b = point(corner.clone().add(new T.Vector3(paperWidth, 0, 0)));
    const c = point(corner.addScaledVector(up, -paperHeight));
    const w = page.offsetWidth,
      h = page.offsetHeight;
    page.style.transform =
      'matrix(' +
      [(b.x - a.x) / w, (b.y - a.y) / w, (c.x - a.x) / h, (c.y - a.y) / h, a.x, a.y].join(',') +
      ')';
    page.style.visibility = normal.dot(forward) > 0.025 ? 'visible' : 'hidden';
  }

  // Render on demand, including a short ease when switching views.
  let lastFrame = 0;
  function animate(time) {
    const elapsed = lastFrame ? time - lastFrame : 16;
    lastFrame = time;
    const ease = 1 - Math.exp(-elapsed / 84);
    frame = 0;
    if (!body.classList.contains('live')) return;
    let pending = false;
    for (const key in goal) {
      const d = goal[key] - current[key];
      if (reduced.matches || Math.abs(d) < 0.0002) current[key] = goal[key];
      else {
        current[key] += d * ease;
        pending = true;
      }
    }
    draw();
    if (pending) requestDraw();
    else lastFrame = 0;
  }
  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function mode(value) {
    exploring = value;
    body.classList.toggle('exploring', value);
    button.querySelector('span').textContent = value ? 'Read page' : 'View typewriter';
    button
      .querySelector('path')
      .setAttribute(
        'd',
        value ? 'M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5' : 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
      );
  }

  function reset(wide, instant = false) {
    mode(wide);
    const { focus, scale } = wide ? overview : reading;
    current.yaw = Math.atan2(Math.sin(current.yaw), Math.cos(current.yaw));
    Object.assign(goal, focus, { yaw: wide ? -0.48 : 0, pitch: wide ? 0.53 : tilt, zoom: scale });
    if (instant) Object.assign(current, goal);
    requestDraw();
  }
  function rotate(dx, dy) {
    if (!exploring) {
      mode(true);
      Object.assign(goal, overview.focus, { zoom: overview.scale });
    }
    goal.yaw -= dx;
    goal.pitch = clamp(goal.pitch + dy, 0.025, 1.48);
    requestDraw();
  }

  // Offset the camera in its own horizontal and vertical directions.
  function pan(dx, dy) {
    const { yaw, pitch } = goal;
    goal.x += dx * Math.cos(yaw) - dy * Math.sin(yaw) * Math.sin(pitch);
    goal.y += dy * Math.cos(pitch);
    goal.z -= dx * Math.sin(yaw) + dy * Math.cos(yaw) * Math.sin(pitch);
    if (!exploring) mode(true);
    requestDraw();
  }

  function zoomBy(factor, px, py) {
    const scale = clamp(goal.zoom * factor, overview.scale * 0.65, Math.max(reading.scale * 3, 160));
    // Keep the world point under the pointer stationary.
    const delta = 1 / goal.zoom - 1 / scale;
    pan((px - width / 2) * delta, (height / 2 - py) * delta);
    goal.zoom = scale;
  }

  const pointers = new Map();
  const distance = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  function startDrag(e) {
    if (e.button !== 0 || e.target.closest('a')) return;
    // Keep desktop text selection intact. On touchscreens, the sheet
    // covers most of the screen, so allow gestures on the text as well.
    if (e.pointerType === 'mouse' && page.contains(e.target) && e.target !== page && !e.shiftKey) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
  }
  canvas.onpointerdown = page.onpointerdown = startDrag;
  canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId);
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const old = pointers.size === 2 ? distance() : 0;
    pointers.set(e.pointerId, e);
    const dx = e.clientX - prev.clientX,
      dy = e.clientY - prev.clientY;
    if (!dx && !dy) return;
    if (old) {
      pan(-dx / (2 * goal.zoom), dy / (2 * goal.zoom));
      const [a, b] = pointers.values();
      zoomBy(distance() / old, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
    } else if (e.shiftKey) {
      pan(-dx / goal.zoom, dy / goal.zoom);
    } else {
      const rate = (2 * Math.PI) / Math.max(550, width * 0.85);
      rotate(dx * rate, dy * rate);
    }
  };
  window.addEventListener(
    'wheel',
    (e) => {
      if (!body.classList.contains('live') || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
    },
    { passive: false },
  );
  button.onclick = () => reset(!exploring);
  window.addEventListener('keydown', (e) => {
    if (!body.classList.contains('live') || e.ctrlKey || e.altKey || e.metaKey) return;
    switch (e.key) {
      case 'Escape':
        reset(false);
        break;
      case 'ArrowLeft':
        rotate(-0.15, 0);
        break;
      case 'ArrowRight':
        rotate(0.15, 0);
        break;
      case 'ArrowUp':
        rotate(0, 0.1);
        break;
      case 'ArrowDown':
        rotate(0, -0.1);
        break;
      case '+':
      case '=':
        zoomBy(1.15, width / 2, height / 2);
        break;
      case '-':
        zoomBy(1 / 1.15, width / 2, height / 2);
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  canvas.addEventListener('webglcontextlost', () => {
    body.classList.remove('live');
    page.removeAttribute('style');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    body.classList.add('live');
    layout();
  });
  window.addEventListener('resize', layout);
  layout();
  new ResizeObserver(layout).observe(page);
})();
