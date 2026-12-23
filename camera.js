(() => {
  const canvas = document.querySelector('canvas');
  const page = document.querySelector('main');
  const views = document.querySelectorAll('[data-view]');
  const body = document.body;
  const preview = document.querySelector('#preview');
  const instructions = document.querySelector('#instructions');
  const settings = document.querySelector('details');
  const arrival = document.querySelector('#arrival');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let day = true;
  let active = null;
  let selected = 'home';

  const feed = { y: 6.89, z: -3.91, radius: 0.815, tilt: 0.34 };
  const paperWidth = 8.5;
  const wrap = 0.76;
  const degrees = 180 / Math.PI;
  const homeImageSuffix = '.webp?v=15';

  // The fallback stills use the same framing as the live Home view.
  function homeFraming() {
    const aspect = innerWidth / innerHeight;
    if (aspect < 0.85) return { format: 'portrait', x: -3.24 };
    if (aspect < 62 / 46.2) return { format: 'square', x: -6.24 };
    return { format: 'wide', x: -9.24 };
  }

  function homePose() {
    return {
      x: homeFraming().x,
      y: 12.85,
      z: -5.85,
      distance: 36,
      yaw: -0.112,
      pitch: 0.3614,
      zoom: Math.min(innerWidth / 62, innerHeight / 46.2),
    };
  }

  // Travel from standing eye height inside the doorway to the Home camera,
  // passing left of the swivel chair. Keep the focal length fixed throughout.
  function walkPose(home, progress) {
    if (progress >= 1) return home;
    const t = progress * progress * (3 - 2 * progress);
    const stride = 2 * Math.PI * t;
    const mix = (a, b) => a + (b - a) * t;
    const x = mix(-3, home.x);
    const y = mix(9, home.y);
    const z = mix(-8, home.z);
    const reach = home.distance * Math.cos(home.pitch);
    const eyeX = mix(0, home.x + reach * Math.sin(home.yaw)) - 0.75 * Math.sin(stride);
    const eyeY = mix(35, home.y + home.distance * Math.sin(home.pitch)) + 0.45 * (1 - Math.cos(2 * stride));
    const eyeZ = mix(86, home.z + reach * Math.cos(home.yaw));
    const distance = Math.hypot(eyeX - x, eyeY - y, eyeZ - z);
    return {
      x, y, z, distance,
      yaw: Math.atan2(eyeX - x, eyeZ - z),
      pitch: Math.asin((eyeY - y) / distance),
      zoom: home.distance * home.zoom / distance,
    };
  }

  // Project the same HTML onto both the still and the WebGL sheet. Keep
  // translation outside the perspective matrix to avoid text drift in WebKit.
  function projectPage(viewMatrix, focal, h) {
    const plane = viewMatrix
      .translate(0, feed.y, feed.z)
      .rotate(-feed.tilt * degrees, 0, 0)
      .translate(-paperWidth / 2, h - wrap, feed.radius);
    const a = plane.transformPoint({ x: 0, y: 0 });
    const b = plane.transformPoint({ x: paperWidth, y: 0 });
    const c = plane.transformPoint({ x: 0, y: -h });
    // Avoid extreme CSS perspective transforms when zooming past the sheet.
    const corners = [a, b, c, plane.transformPoint({ x: paperWidth, y: -h })];
    const halfW = innerWidth / (2 * focal);
    const halfH = innerHeight / (2 * focal);
    if (
      corners.some((p) => p.z >= 0) ||
      corners.every((p) => p.x < p.z * halfW) ||
      corners.every((p) => p.x > -p.z * halfW) ||
      corners.every((p) => p.y < p.z * halfH) ||
      corners.every((p) => p.y > -p.z * halfH)
    ) {
      page.style.visibility = 'hidden';
      return;
    }
    const left = (-focal * a.x) / a.z;
    const top = (focal * a.y) / a.z;
    const w = page.offsetWidth;
    const height = page.offsetHeight;
    page.style.visibility = 'visible';
    page.style.left = innerWidth / 2 + left + 'px';
    page.style.top = innerHeight / 2 + top + 'px';

    // Looking straight at the page needs no perspective or 3D layer.
    if (Math.abs(a.z - b.z) < 1e-6 && Math.abs(a.z - c.z) < 1e-6) {
      const scale = (-focal * paperWidth) / (a.z * w);
      page.style.transform = 'scale(' + scale + ')';
      return;
    }
    const column = (p, n) => [
      (focal * p.x + left * p.z) / n,
      (-focal * p.y + top * p.z) / n,
      0,
      (a.z - p.z) / n,
    ];
    const matrix = [
      ...column(b, w),
      ...column(c, height),
      0, 0, 1, 0,
      0, 0, 0, -a.z,
    ];
    page.style.transform = 'matrix3d(' + matrix.map((x) => x / -a.z).join(',') + ')';
  }

  function showPreviewText() {
    if (active) return;
    const home =
      selected === 'home' &&
      preview.complete &&
      preview.naturalWidth > 0 &&
      preview.src.endsWith(homeImageSuffix);
    body.classList.toggle('projected', home);
    page.hidden = selected !== 'page' && !home;
    if (!home) {
      page.removeAttribute('style');
      return;
    }
    projectLetter(homePose());
  }

  // Both the fallback stills and entrance clips leave the Letter sheet blank.
  function projectLetter({ x, y, z, distance, yaw, pitch, zoom }) {
    const view = new DOMMatrix()
      .translate(0, 0, -distance)
      .rotate(pitch * degrees, 0, 0)
      .rotate(0, -yaw * degrees, 0)
      .translate(-x, -y, -z);
    projectPage(view, distance * zoom, 11);
  }

  function showStill() {
    preview.hidden = selected === 'page';
    if (preview.hidden) return showPreviewText();
    const prefix = 'views/' + (day ? 'day-' : 'night-');
    const home = selected === 'home';
    preview.classList.toggle('home', home);
    const src = prefix + (home ? homeFraming().format + homeImageSuffix : selected + '.jpg?v=15');
    if (preview.getAttribute('src') !== src) preview.src = src;
    showPreviewText();
  }

  const fonts = Promise.allSettled([
    document.fonts.load('16px "Kingthings Trypewriter 2"'),
    document.fonts.load('32px "1942 Report"'),
  ]);
  preview.onload = async () => {
    await fonts;
    showPreviewText();
    if (!active && !body.classList.contains('projected')) return finishArrival();
    if (!active) reveal(true).catch(finishArrival);
  };
  preview.onerror = () => {
    if (preview.src.endsWith(homeImageSuffix)) {
      preview.src = 'views/' + (day ? 'day' : 'night') + '-home.jpg?v=15';
    } else choose('page');
  };

  function markView(name) {
    selected = name;
    for (const b of views) b.setAttribute('aria-pressed', String(b.dataset.view === name));
  }

  function choose(name) {
    const skipping = arrival.isConnected;
    if (skipping) finishArrival();
    settings.open = false;
    if (active) {
      active.reset(name, skipping);
    } else {
      markView(name);
      showStill();
      window.scrollTo(0, 0);
    }
  }

  // Decode the hinged door alongside the scene. A missing door must never
  // hold up a usable study. The entrance runs only on the first visit to Home.
  async function loadWall() {
    if (reduced.matches) return false;
    const wall = new Image();
    wall.src = 'views/door.webp';
    await wall.decode();
    arrival.style.setProperty('--wall', 'url("views/door.webp")');
    return true;
  }
  const wallReady = loadWall().catch(() => false);
  let doorTimer, clip;
  // If the first frame is very slow, play the same camera path recorded in
  // the study. This also lets the static site show the two steps without WebGL.
  async function prepareClip() {
    const format = homeFraming().format;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('aria-hidden', 'true');
    video.preload = 'auto';
    const ready = new Promise((resolve) => {
      video.oncanplaythrough = () => resolve(true);
      video.onerror = () => resolve(false);
      setTimeout(() => resolve(false), 1600);
    });
    video.src = 'views/entrance/' + (day ? 'day-' : 'night-') + format + '.mp4';
    if (!(await ready) || !arrival.isConnected || format !== homeFraming().format) {
      video.removeAttribute('src');
      video.load();
      return;
    }
    clip = video;
    page.before(clip);
    active?.prepareHome();
    projectLetter(walkPose(homePose(), 0));
  }

  function throughDoor() {
    clearTimeout(doorTimer);
    if (!clip) return active?.walkIn();
    const video = clip;
    function followFrame(time, frame) {
      if (clip !== video) return;
      // Frame 0 is the doorway and frame 43 is exactly Home.
      projectLetter(walkPose(homePose(), frame.mediaTime * 30 / 43));
      video.requestVideoFrameCallback(followFrame);
    }
    video.requestVideoFrameCallback(followFrame);
    video.onended = video.onerror = finishArrival;
    video.play().catch(finishArrival);
    doorTimer = setTimeout(finishArrival, 2400);
  }

  function finishArrival() {
    if (!arrival.isConnected) return;
    clearTimeout(doorTimer);
    if (clip) {
      clip.pause();
      clip.remove();
      clip = null;
      projectLetter(homePose());
    }
    body.classList.remove('arriving', 'entering');
    arrival.remove();
    arrival.replaceChildren();
  }
  async function reveal(slow) {
    if (!arrival.isConnected || body.classList.contains('entering')) return;
    const available = await Promise.race([wallReady, new Promise((r) => setTimeout(r, 300))]);
    if (!arrival.isConnected) return;
    if (!available || reduced.matches || selected !== 'home') return choose(selected);
    const aspect = innerWidth / innerHeight;
    if (slow && aspect >= 3 / 8 && aspect <= 3 && 'requestVideoFrameCallback' in HTMLVideoElement.prototype)
      await prepareClip();
    if (!active && !clip) return finishArrival();
    // Give the browser a paint with both the wall and the finished sheet in place.
    requestAnimationFrame(() => {
      if (!arrival.isConnected) return;
      arrival.querySelector('.journey').inert = true;
      body.classList.add('entering');
      // Also advance if the browser cancels the CSS animation.
      doorTimer = setTimeout(throughDoor, 1400);
    });
  }
  arrival.addEventListener('animationend', (e) => {
    if (e.animationName === 'pass-through') throughDoor();
  });
  arrival.addEventListener('click', () => {
    if (body.classList.contains('entering')) choose('home');
  });
  document.querySelector('#read-now').onclick = () => choose('page');

  function fallback(error) {
    if (error) console.warn('Using static study views', error);
    if (body.classList.contains('entering')) finishArrival();
    active = null;
    body.classList.add('ready');
    body.classList.remove('live', 'rendered', 'exploring');
    page.removeAttribute('style');
    instructions.textContent = 'Showing still views because 3D is unavailable. Esc returns to the page.';
    settings.open = false;
    showStill();
  }
  for (const b of views) b.onclick = () => choose(b.dataset.view);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') choose('page');
  });
  window.addEventListener('resize', () => {
    if (clip) finishArrival();
    if (!active && body.classList.contains('ready') && selected === 'home') showStill();
  });
  const skies = {};
  const sky = (day) => (skies[day] ??= loadStudyImage(day ? 'day' : 'night'));

  async function changeLighting(value) {
    day = value;
    if (!active) {
      if (body.classList.contains('ready')) showStill();
      return;
    }
    const image = await sky(value);
    if (day === value) active?.light(value, image);
  }

  async function init() {
    followSun((value) => changeLighting(value).catch(fallback));
    markView(selected);
    const scripts = new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve));
    // Let the browser paint before asking it to initialize the GPU.
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    const gl = canvas.getContext('webgl2', { antialias: true });
    if (!gl) return fallback();
    canvas.addEventListener('webglcontextlost', () => fallback());

    // Decode the visible materials in parallel with the remaining scripts.
    const [wood, rug] = await Promise.all([
      loadStudyImage('wood'),
      loadStudyImage('rug'),
      sky(day),
      scripts,
      fonts,
    ]);
    // The visitor may have changed lighting while the materials loaded.
    const landscape = await sky(day);
    if (!window.THREE || gl.isContextLost()) return fallback();
    start(window.THREE, { wood, rug }, landscape);
  }
  if (!body.classList.replace('starting', 'arriving')) choose('page');
  init().catch(fallback);

  function start(T, images, landscape) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(40, 1, 0.12, 360);
    const studio = new T.RoomEnvironment();
    const pmrem = new T.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(studio).texture;
    scene.environmentIntensity = 0.39;
    pmrem.dispose();
    studio.dispose();

    scene.add(buildUnderwood(T, feed));

    // The DOM and the textured mesh share the same perspective transform.
    const { tilt, radius } = feed;
    const up = new T.Vector3(0, Math.cos(tilt), -Math.sin(tilt));
    const normal = new T.Vector3(0, Math.sin(tilt), Math.cos(tilt));
    // The HTML sits on the tangent plane. Only the blank margins bend.
    const origin = new T.Vector3(0, feed.y, feed.z)
      .addScaledVector(normal, radius)
      .addScaledVector(up, -wrap);
    const geometry = new T.PlaneGeometry(paperWidth, 1, 1, 160);
    const { position, uv } = geometry.attributes;
    function shapeSheet(h) {
      for (let i = 0; i < position.count; i++) {
        const s = uv.getY(i) * h;
        const angle = Math.min(0, s - wrap) / radius;
        const curl = Math.max(0, s - h + 0.5) / 1.45;
        const y = s < wrap ? wrap + radius * Math.sin(angle) : s + 1.45 * (Math.sin(curl) - curl);
        position.setY(i, y - h / 2);
        position.setZ(i, radius * (Math.cos(angle) - 1) + 1.45 * (Math.cos(curl) - 1));
      }
      position.needsUpdate = true;
      geometry.computeBoundingSphere();
    }
    const paper = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        alphaTest: 0.5,
      }),
    );
    paper.castShadow = true;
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
      // Reuse a tile of fine grain and sample the shading curves instead of
      // evaluating two random numbers, exp and sin for every paper pixel.
      const grain = Float32Array.from({ length: 256 * 256 }, () => (random() + random() - 1) * 11);
      const edgeShade = Float32Array.from({ length: 256 }, (_, i) => 7 * Math.exp(-i / 32));
      const ripple = Float32Array.from(
        { length: w + Math.ceil((h * 3) / 11) },
        (_, i) => 1.5 * Math.sin(i * 0.011),
      );
      for (let y = 0; y < h; y++) {
        const fade = 85 * Math.exp((y - h) / 78) + (2 * y) / h;
        const row = (y & 255) * 256;
        const shift = Math.round((y * 3) / 11);
        for (let x = 0; x < w; x++) {
          const distance = Math.min(x - left[y], w - x - right[y], y - top[x], h - y - bottom[x]);
          const i = (y * w + x) * 4;
          if (distance <= 0) continue;
          const shadow = distance < 64 ? edgeShade[Math.floor(distance * 4)] : 0;
          const tone = grain[row + (x & 255)] - fade - shadow + ripple[x + shift] - (2 * x) / w;
          img.data[i] = 253 + tone;
          img.data[i + 1] = 250 + tone;
          img.data[i + 2] = 239 + tone;
          img.data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      const texture = new T.CanvasTexture(sheet);
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 4;
      return texture;
    }

    const current = { yaw: 0, pitch: tilt, zoom: 1, distance: 28, x: 0, y: 0, z: 0 };
    const goal = { ...current };
    let width,
      height,
      paperHeight,
      poses,
      view = selected,
      frame = 0;
    const study = buildStudy(T, scene, images, requestDraw);
    // Lamplight fades across the sheet from the left.
    paper.geometry.setAttribute(
      'color',
      new T.Float32BufferAttribute(new Float32Array(position.count * 3).fill(1), 3),
    );
    paper.material.vertexColors = true;
    function light(day, image) {
      study.lighting(day, image);
      renderer.shadowMap.needsUpdate = true;
      requestDraw();
      const color = paper.geometry.attributes.color;
      const left = new T.Color(day ? 0xffffff : 0xffdfae);
      const right = new T.Color(day ? 0xffffff : 0xc6ac90);
      for (let i = 0; i < position.count; i++) {
        const c = uv.getX(i) ? right : left;
        const v = uv.getY(i);
        const shade = 1 - 0.43 * Math.max(0, 1 - v * 14) - 0.07 * Math.max(0, 1 - (1 - v) * 22);
        color.setXYZ(i, c.r * shade, c.g * shade, c.b * shade);
      }
      color.needsUpdate = true;
    }
    const clamp = T.MathUtils.clamp;
    let walkStart = null;
    function walkIn() {
      walkStart = performance.now();
      requestDraw();
    }
    active = { reset, light, walkIn, prepareHome: () => draw(1) };
    light(day, landscape);
    if (!body.classList.contains('projected')) page.style.visibility = 'hidden';
    page.hidden = false;
    body.classList.add('live', 'projected');

    function layout() {
      if (!body.classList.contains('live')) return;
      const h = (paperWidth * page.offsetHeight) / page.offsetWidth;
      const ratio = Math.min(2, devicePixelRatio, Math.sqrt(4000000 / (innerWidth * innerHeight)));
      if (
        width === innerWidth &&
        height === innerHeight &&
        paperHeight === h &&
        renderer.getPixelRatio() === ratio
      )
        return;
      width = innerWidth;
      height = innerHeight;
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height);
      if (paperHeight !== h) {
        paperHeight = h;
        shapeSheet(h);
        paper.position.copy(origin).addScaledVector(up, h / 2);
        paper.material.map?.dispose();
        paper.material.map = stationery(h / paperWidth);
        paper.material.needsUpdate = true;
        renderer.shadowMap.needsUpdate = true;
      }
      const clearance = width < 1100 ? 80 : 28;
      const scale = Math.min(
        (width * 0.965) / paperWidth,
        Math.max(height * 0.68, height - clearance) / h,
      );
      const focus = paper.position.clone().addScaledVector(up, (-clearance * 0.32) / scale);
      const fit = (w, h) => Math.min(width / w, height / h);
      const middle = origin.y + h * up.y * 0.5;
      poses = {
        home: homePose(),
        page: { ...focus, distance: 32, yaw: 0, pitch: tilt, zoom: scale },
        desk: {
          x: 0,
          y: middle * 0.61,
          z: -3.4,
          distance: 36,
          yaw: -0.105,
          pitch: 0.364,
          zoom: fit(37, h + 18.8),
        },
        room: {
          x: 0,
          y: 13,
          z: -24,
          distance: 120,
          yaw: 0,
          pitch: 0.487,
          zoom: fit(width < height ? 145 : 162, 133),
        },
        // Frame all four rows, leaving room for the controls on short screens.
        books: {
          x: -66.7,
          y: 16.6,
          z: -43.7,
          distance: 52,
          yaw: 1.28,
          pitch: 0.01,
          zoom: fit(46, 49),
        },
      };
      reset(view, true);
    }

    function draw(progress) {
      const { yaw, pitch, zoom, x, y, z, distance } = walkPose(current, progress);
      const forward = new T.Vector3(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      );
      const target = new T.Vector3(x, y, z);
      camera.position.copy(target).addScaledVector(forward, distance);
      // Keep the camera inside the walls even when the visitor pans.
      camera.position.x = clamp(camera.position.x, -83, 83);
      camera.position.y = clamp(camera.position.y, 0.65, 74);
      camera.position.z = clamp(camera.position.z, -90, 91);
      camera.lookAt(target);
      camera.aspect = width / height;
      camera.fov = (2 * Math.atan(height / (2 * distance * zoom)) * 180) / Math.PI;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      // Keep the backrest out of the typist's sightline for close views.
      study.deskChair.visible = distance > 49 || camera.position.z < 9 || camera.position.x < 6;
      const initial = !body.classList.contains('rendered');
      const before = initial && performance.now();
      renderer.render(scene, camera);
      if (initial) {
        const gl = renderer.getContext();
        const pixel = new Uint8Array(4);
        gl.readPixels(
          Math.floor(gl.drawingBufferWidth / 2),
          Math.floor(gl.drawingBufferHeight / 2),
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixel,
        );
        if (gl.isContextLost() || !(pixel[0] || pixel[1] || pixel[2]))
          throw new Error('Empty first frame');
        preview.hidden = true;
        body.classList.add('rendered', 'ready');
      }

      if (view === 'books' || normal.dot(camera.position.clone().sub(origin)) <= 0.2) {
        page.style.visibility = 'hidden';
      } else {
        projectPage(new DOMMatrix(camera.matrixWorldInverse.elements), distance * zoom, paperHeight);
      }
      if (initial) reveal(performance.now() - before > 1200).catch(fallback);
    }

    // Render on demand, including a short ease when switching views.
    let lastFrame = 0;
    let pageDeadline = 0;
    function animate(time) {
      const elapsed = lastFrame ? time - lastFrame : 16;
      lastFrame = time;
      // Stop moving the type at subpixel distances once the reading view lands.
      const reading = view === 'page';
      const snap = reduced.matches || (reading && time >= pageDeadline);
      const ease = 1 - Math.exp(-elapsed / (reading ? 34 : 84));
      frame = 0;
      if (!body.classList.contains('live')) return;
      let pending = false;
      for (const key in goal) {
        const d = goal[key] - current[key];
        if (snap || Math.abs(d) < 0.0002) current[key] = goal[key];
        else {
          current[key] += d * ease;
          pending = true;
        }
      }
      const arriving = arrival.isConnected && !clip && view === 'home' && !reduced.matches;
      const progress = !arriving ? 1 : walkStart === null ? 0 : clamp((time - walkStart) / 1450, 0, 1);
      try {
        draw(progress);
      } catch (error) {
        fallback(error);
        return;
      }
      if (walkStart !== null) {
        if (progress < 1) pending = true;
        else {
          walkStart = null;
          finishArrival();
        }
      }
      if (pending) requestDraw();
      else lastFrame = 0;
    }
    function requestDraw() {
      if (!frame) frame = requestAnimationFrame(animate);
    }

    function mode(name) {
      markView(name);
      view = name;
      body.classList.toggle('exploring', name !== 'page');
    }
    function reset(name, instant = false) {
      mode(name);
      if (name === 'page') pageDeadline = performance.now() + 210;
      current.yaw = Math.atan2(Math.sin(current.yaw), Math.cos(current.yaw));
      Object.assign(goal, poses[name]);
      if (instant) Object.assign(current, goal);
      requestDraw();
    }
    function rotate(dx, dy) {
      if (view === 'page') {
        mode('desk');
        Object.assign(goal, poses.desk, { yaw: 0 });
      }
      const previousYaw = goal.yaw;
      goal.yaw -= dx;
      // Move the focus around the desk without losing the visitor's pan offset.
      if (view === 'room') {
        goal.x += 21 * (Math.sin(previousYaw) - Math.sin(goal.yaw));
        goal.z += 24 * (Math.cos(previousYaw) - Math.cos(goal.yaw));
      }
      if (view === 'books') goal.yaw = clamp(goal.yaw, 1.07, 2.45);
      goal.pitch = clamp(goal.pitch + dy, view === 'room' ? 0.3 : 0, view === 'room' ? 0.525 : 1.44);
      requestDraw();
    }

    // Offset the camera in its own horizontal and vertical directions.
    function pan(dx, dy) {
      const { yaw, pitch } = goal;
      goal.x += dx * Math.cos(yaw) - dy * Math.sin(yaw) * Math.sin(pitch);
      goal.y += dy * Math.cos(pitch);
      goal.z -= dx * Math.sin(yaw) + dy * Math.cos(yaw) * Math.sin(pitch);
      if (view === 'page') mode('desk');
      requestDraw();
    }

    function zoomBy(factor, px, py) {
      const minZoom =
        view === 'room' ? poses.room.zoom * 0.93 : Math.min(poses.home.zoom, poses.desk.zoom) * 0.67;
      const scale = clamp(goal.zoom * factor, minZoom, Math.max(poses.page.zoom * 3, 160));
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
      if (e.pointerType === 'mouse' && page.contains(e.target) && e.target !== page && !e.shiftKey)
        return;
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
        if (arrival.isConnected || !body.classList.contains('live')) return;
        if (e.ctrlKey || e.metaKey || e.target.closest('nav')) return;
        e.preventDefault();
        zoomBy(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
      },
      { passive: false },
    );
    window.addEventListener('keydown', (e) => {
      if (arrival.isConnected || !body.classList.contains('live')) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.target.tagName === 'SELECT' && e.key !== 'Escape') return;
      switch (e.key) {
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
    function resize() {
      try {
        layout();
      } catch (error) {
        fallback(error);
      }
    }
    window.addEventListener('resize', resize);
    layout();
    new ResizeObserver(resize).observe(page);
  }
})();
