/* Scroll-driven house on the home page: plan, structure, exterior, interior.
   Loads Three.js only when the section is close. If WebGL or the library is unavailable,
   or the visitor prefers reduced motion, the section stays as four plain steps with pictures. */
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
const section = document.querySelector(".build");

if (section && !matchMedia("(prefers-reduced-motion: reduce)").matches && hasWebGL()) {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    import(THREE_URL).then(start).catch((err) => console.warn("House view not loaded:", err));
  }, { rootMargin: "1200px 0px" });
  io.observe(section);
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) { return false; }
}

function start(T) {
  const stage = section.querySelector(".build-stage");
  const steps = [...section.querySelectorAll(".build-step")];
  const cards = steps.map((s) => s.querySelector(".build-card"));
  const marks = [...section.querySelectorAll(".build-progress li")];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const out = (t) => 1 - Math.pow(1 - t, 3);
  const span = (p, a, b) => clamp((p - a) / (b - a));

  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  stage.prepend(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(28, 1, 1, 160);
  scene.add(new T.HemisphereLight(0xffffff, 0xc9ced8, 1.5));
  const sun = new T.DirectionalLight(0xfff1dc, 2.6);
  sun.position.set(9, 17, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const M = {
    concrete: mat(0xb9bec7), wall: mat(0xf4f2ee), dark: mat(0x2a3446), timber: mat(0xa86a35),
    floor: mat(0xcfa877), stone: mat(0x9aa1ac), grass: mat(0x8fae72, { transparent: true, opacity: 0 }),
    path: mat(0xd9d8d3), leaf: mat(0x5d8a52), trunk: mat(0x6b4a2d), blue: mat(0x3e64ff), soft: mat(0xe9e4da),
    grey: mat(0x77818f), rug: mat(0xdfe6ff), white: mat(0xffffff),
    glass: new T.MeshStandardMaterial({ color: 0xa9c6e8, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.5 })
  };

  // Every animated piece is a function of the scroll position p (0 to 3)
  const anims = [];
  const root = new T.Group(), upper = new T.Group();
  scene.add(root); root.add(upper);
  const unit = new T.BoxGeometry(1, 1, 1); unit.translate(0, 0.5, 0); // grows from its base

  function box(parent, m, w, h, d, x, y, z, a, b, how = "grow") {
    const o = new T.Mesh(unit, m);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    if (a !== undefined) anims.push((p) => {
      const k = out(span(p, a, b));
      o.visible = k > 0.001;
      if (how === "grow") o.scale.y = Math.max(0.001, h * k);
      else if (how === "drop") { o.position.y = y + (1 - k) * 2.5; o.scale.set(w * k || 0.001, h * k || 0.001, d * k || 0.001); }
      else o.scale.set(w * k || 0.001, h, d * k || 0.001);
    });
    return o;
  }

  // ---- Dimensions in metres: 12 x 9 footprint, two storeys
  const X0 = -6, X1 = 6, Z0 = -4.5, Z1 = 4.5, H = 3.1, S = 0.22, TH = 0.2, G = 0.3, U0 = -6, U1 = 2.4;
  const F1 = G + H + S;

  // ---- Sheet, grid and floor plan
  const blue = new T.LineBasicMaterial({ color: 0x3e64ff, transparent: true });
  const thin = new T.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.55 });
  const grid = new T.GridHelper(26, 26, 0xd3dae8, 0xd9dfea);
  grid.material.transparent = true;
  grid.position.y = -0.02;
  scene.add(grid);
  const shadow = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.16 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.03; shadow.receiveShadow = true;
  scene.add(shadow);

  const plan = new T.Group(); scene.add(plan);
  function lines(pts, m) {
    const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    plan.add(new T.LineSegments(g, m));
  }
  const seg = [], Y = 0.03;
  const L = (x1, z1, x2, z2) => seg.push(x1, Y, z1, x2, Y, z2);
  const R = (x1, z1, x2, z2) => { L(x1, z1, x2, z1); L(x2, z1, x2, z2); L(x2, z2, x1, z2); L(x1, z2, x1, z1); };
  R(X0, Z0, X1, Z1); R(X0 + TH, Z0 + TH, X1 - TH, Z1 - TH);
  [[-1.6, Z0, -1.6, -0.2], [X0, -0.2, -2.6, -0.2], [2.6, Z0, 2.6, 0.6], [3.6, 0.6, X1, 0.6]].forEach(([a, b, c, d]) => {
    const v = a === c, o = 0.07;
    if (v) { L(a - o, b, a - o, d); L(a + o, b, a + o, d); } else { L(a, b - o, c, b - o); L(a, b + o, c, b + o); }
  });
  // furniture outlines and door swings
  R(-5.4, 2.2, -3.2, 3.2); R(-4.9, 0.9, -3.7, 1.6); R(0.2, -3.2, 1.6, -1.6); R(3.4, -4.1, 5.6, -1.9); R(-5.6, -4.2, -2, -3.5);
  const arc = (cx, cz, r, a0, a1) => { for (let i = 0; i < 12; i++) { const a = a0 + (a1 - a0) * i / 12, b = a0 + (a1 - a0) * (i + 1) / 12; L(cx + r * Math.cos(a), cz + r * Math.sin(a), cx + r * Math.cos(b), cz + r * Math.sin(b)); } L(cx, cz, cx + r * Math.cos(a1), cz + r * Math.sin(a1)); };
  arc(0.6, Z1, 1.1, Math.PI, Math.PI * 1.5); arc(-2.6, -0.2, 0.9, 0, Math.PI / 2); arc(2.6, 0.6, 0.9, 0, Math.PI / 2);
  for (let i = 0; i < 8; i++) L(4 + i * 0.22, 2.6, 4 + i * 0.22, 4.2);
  L(4, 2.6, 5.54, 2.6); L(4, 4.2, 5.54, 4.2);
  lines(seg, blue);
  const dim = []; const D = (a, b, c, d) => dim.push(a, Y, b, c, Y, d);
  D(X0, 5.7, X1, 5.7); D(X0 - 1.2, Z0, X0 - 1.2, Z1);
  [[X0, 5.7], [X1, 5.7], [-1.6, 5.7], [2.6, 5.7], [X0 - 1.2, Z0], [X0 - 1.2, Z1], [X0 - 1.2, -0.2]].forEach(([x, z]) => D(x - 0.22, z + 0.22, x + 0.22, z - 0.22));
  lines(dim, thin);

  const labelMats = [];
  function label(text, x, z, size, rot = 0) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 96;
    const g = c.getContext("2d");
    g.font = "600 58px Archivo, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1e293b";
    g.fillText(text, 256, 50);
    const t = new T.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace;
    const m = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
    const o = new T.Mesh(new T.PlaneGeometry(size * 5.33, size), m);
    o.rotation.set(-Math.PI / 2, 0, rot); o.position.set(x, 0.05, z);
    plan.add(o); labelMats.push(m);
  }
  label("Kitchen", -3.8, -2, 0.62); label("Dining", 0.9, -0.8, 0.62); label("Bedroom", 4.4, -0.8, 0.62);
  label("Living", -1.6, 2.6, 0.62); label("Stair", 4.8, 1.9, 0.5);
  label("12.00 m", 0.4, 6.3, 0.62); label("9.00 m", X0 - 1.85, 0.6, 0.62, Math.PI / 2);

  // ---- Structure
  box(root, M.concrete, 12.4, G, 9.4, 0, 0, 0, 0.12, 0.35);
  const cx = [X0 + 0.15, -1.6, 2.4, X1 - 0.15], cz = [Z0 + 0.15, 0, Z1 - 0.15];
  cx.forEach((x, i) => cz.forEach((z, j) => {
    const d = 0.04 * (i + j);
    box(root, M.concrete, 0.3, H, 0.3, x, G, z, 0.28 + d, 0.58 + d);
    if (x <= 2.5) box(upper, M.concrete, 0.3, H, 0.3, x, F1, z, 0.68 + d, 0.92 + d);
  }));
  cz.forEach((z) => box(upper, M.concrete, 12, 0.28, 0.24, 0, G + H - 0.28, z, 0.55, 0.7, "spread"));
  box(upper, M.concrete, 12.2, S, 9.2, 0, G + H, 0, 0.62, 0.78, "spread");
  box(upper, M.concrete, 8.8, S, 9.6, (U0 + U1) / 2, F1 + H, 0, 0.9, 1, "spread");

  // ---- Walls with openings. Openings: [centre, width, sill, height]
  function wall(parent, m, axis, fixed, from, to, y, opens, a, b, thick = TH, h = H) {
    const put = (m2, c, w, yy, hh, how) => axis === "x"
      ? box(parent, m2, w, hh, thick, c, yy, fixed, a, b, how) : box(parent, m2, thick, hh, w, fixed, yy, c, a, b, how);
    let at = from;
    opens.slice().sort((p, q) => p[0] - q[0]).forEach(([c, w, sill, oh, kind]) => {
      const l = c - w / 2, r = c + w / 2;
      if (l > at) put(m, (at + l) / 2, l - at, y, h);
      if (sill > 0) put(m, c, w, y, sill);
      if (sill + oh < h - 0.01) put(m, c, w, y + sill + oh, h - sill - oh);
      const t0 = a + 0.3, t1 = b + 0.3, gm = kind === "door" ? M.blue : M.glass;
      const pane = axis === "x" ? box(parent, gm, w - 0.1, oh - 0.06, 0.06, c, y + sill, fixed, t0, t1) : box(parent, gm, 0.06, oh - 0.06, w - 0.1, fixed, y + sill, c, t0, t1);
      if (kind !== "door") pane.castShadow = false;
      const bar = (cc, ww, yy, hh) => axis === "x" ? box(parent, M.dark, ww, hh, 0.12, cc, yy, fixed, t0, t1) : box(parent, M.dark, 0.12, hh, ww, fixed, yy, cc, t0, t1);
      bar(l + 0.04, 0.08, y + sill, oh); bar(r - 0.04, 0.08, y + sill, oh); bar(c, w, y + sill + oh - 0.08, 0.08);
      if (w > 1.6 && kind !== "door") bar(c, 0.06, y + sill, oh);
      at = r;
    });
    if (to > at) put(m, (at + to) / 2, to - at, y, h);
  }
  wall(root, M.wall, "x", Z1 - 0.1, X0, X1, G, [[-3.6, 3.4, 0.1, 2.6], [0, 1.2, 0, 2.4, "door"], [4.4, 1.4, 0.9, 1.5]], 1.08, 1.4);
  wall(root, M.wall, "x", Z0 + 0.1, X0, X1, G, [[-3.8, 2, 1, 1.4], [0.5, 2.2, 0.4, 2.1], [4.4, 1.8, 0.9, 1.5]], 1.08, 1.4);
  wall(root, M.wall, "z", X0 + 0.1, Z0 + 0.2, Z1 - 0.2, G, [[2.2, 2, 0.6, 1.8], [-2.4, 1.4, 1, 1.4]], 1.12, 1.44);
  wall(root, M.stone, "z", X1 - 0.1, Z0 + 0.2, Z1 - 0.2, G, [[-2, 2, 0.9, 1.5]], 1.12, 1.44);
  const rooms = new T.Group(); rooms.position.y = G; root.add(rooms);
  // inside partitions, lower than full height so the furnished view reads clearly (lowered further in pose)
  wall(rooms, M.wall, "z", -1.6, Z0 + 0.2, -0.2, 0, [], 1.2, 1.5, 0.14, H - 0.02);
  wall(rooms, M.wall, "x", -0.2, X0 + 0.2, -2.6, 0, [], 1.2, 1.5, 0.14, H - 0.02);
  wall(rooms, M.wall, "z", 2.6, Z0 + 0.2, 0.6, 0, [], 1.2, 1.5, 0.14, H - 0.02);
  wall(rooms, M.wall, "x", 0.6, 3.6, X1 - 0.2, 0, [], 1.2, 1.5, 0.14, H - 0.02);
  // upper storey
  wall(upper, M.wall, "x", Z1 - 0.1, U0, U1, F1, [[-3.9, 2.8, 0.3, 2.3], [0.4, 2, 0.1, 2.5]], 1.32, 1.6);
  wall(upper, M.wall, "x", Z0 + 0.1, U0, U1, F1, [[-3.8, 1.8, 0.9, 1.5], [0.4, 1.8, 0.9, 1.5]], 1.32, 1.6);
  wall(upper, M.wall, "z", U0 + 0.1, Z0 + 0.2, Z1 - 0.2, F1, [[1.6, 2, 0.9, 1.5]], 1.36, 1.64);
  wall(upper, M.wall, "z", U1 - 0.1, Z0 + 0.2, Z1 - 0.2, F1, [[1.2, 3, 0.05, 2.5]], 1.36, 1.64);
  // roof edge, terrace rail, timber screen, canopy
  box(upper, M.dark, 9, 0.34, 9.8, (U0 + U1) / 2, F1 + H + S - 0.1, 0, 1.6, 1.78, "spread");
  box(upper, M.timber, 12.5, 0.36, 0.12, 0, G + H - 0.06, Z1 + 0.12, 1.6, 1.8, "spread");
  for (let i = 0; i < 12; i++) box(upper, M.timber, 0.09, H - 0.1, 0.16, -2.2 + i * 0.17, F1 + 0.02, Z1 + 0.12, 1.6 + i * 0.012, 1.8 + i * 0.012);
  [[4.2, Z1 - 0.06, 3.5, 0.05], [4.2, Z0 + 0.06, 3.5, 0.05], [X1 - 0.06, 0, 0.05, 9]].forEach(([x, z, w, d]) => {
    box(upper, M.glass, w, 0.9, d, x, F1, z, 1.7, 1.86).castShadow = false;
    box(upper, M.dark, w, 0.06, d + 0.03, x, F1 + 0.9, z, 1.72, 1.88, "spread");
  });
  box(upper, M.dark, 2.4, 0.14, 1.5, 0, G + 2.62, Z1 + 0.7, 1.66, 1.82, "spread");
  box(root, M.path, 1.8, 0.2, 0.7, 0, 0, Z1 + 0.5, 1.6, 1.75);
  box(root, M.path, 1.8, 0.06, 2.6, 0, 0, Z1 + 2, 1.64, 1.8, "spread");

  // ---- Garden
  const lawn = new T.Mesh(new T.PlaneGeometry(18, 15), M.grass);
  lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.004, 0.6); lawn.receiveShadow = true; scene.add(lawn);
  const ico = new T.IcosahedronGeometry(1, 1);
  function tree(x, z, s, t) {
    const g = new T.Group(); g.position.set(x, 0, z);
    const tr = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 1.5, 7), M.trunk); tr.position.y = 0.75; g.add(tr);
    [[0, 2.1, 0, 0.95], [0.5, 1.7, 0.2, 0.6], [-0.45, 1.75, -0.2, 0.62]].forEach(([a, b, c, r]) => { const o = new T.Mesh(ico, M.leaf); o.position.set(a, b, c); o.scale.setScalar(r); g.add(o); });
    g.traverse((o) => { o.castShadow = true; });
    root.add(g);
    anims.push((p) => { const k = out(span(p, t, t + 0.22)); g.visible = k > 0.01; g.scale.setScalar(Math.max(0.001, s * k)); });
  }
  tree(-7.8, 5.6, 1.25, 1.68); tree(7.6, 4.4, 1, 1.74); tree(7.4, -4.6, 1.35, 1.7); tree(-7.8, -4.4, 1.1, 1.78);
  for (let i = 0; i < 7; i++) {
    const s = new T.Mesh(ico, M.leaf); s.position.set(1.8 + i * 0.6, 0.2, Z1 + 0.75); s.castShadow = true; root.add(s);
    anims.push((p) => { const k = out(span(p, 1.74 + i * 0.015, 1.92 + i * 0.012)); s.visible = k > 0.01; s.scale.setScalar(Math.max(0.001, 0.3 * k)); });
  }

  // ---- Interior: floor finish and furniture
  box(root, M.floor, 11.6, 0.03, 8.6, 0, G, 0, 1.5, 1.7, "spread");
  let n = 0;
  const f = (m, w, h, d, x, y, z) => { const t = 2.4 + Math.min(n++, 34) * 0.012; return box(root, m, w, h, d, x, G + 0.03 + y, z, t, t + 0.18, "drop"); };
  // living
  f(M.rug, 4, 0.02, 2.8, -3.8, 0, 2.3);
  f(M.grey, 0.95, 0.42, 2.6, -5.2, 0, 2.2); f(M.grey, 0.28, 0.85, 2.6, -5.6, 0, 2.2);
  f(M.blue, 0.2, 0.36, 0.5, -5.25, 0.42, 1.4); f(M.white, 0.2, 0.36, 0.5, -5.25, 0.42, 2.9);
  f(M.timber, 1, 0.32, 1.3, -3.7, 0, 2.2); f(M.soft, 0.85, 0.42, 0.85, -2.3, 0, 3); f(M.soft, 0.85, 0.42, 0.85, -2.3, 0, 1.4);
  f(M.soft, 0.2, 0.8, 0.85, -1.9, 0, 3); f(M.soft, 0.2, 0.8, 0.85, -1.9, 0, 1.4);
  // kitchen
  f(M.white, 3.9, 0.9, 0.65, -3.8, 0, -4); f(M.dark, 3.9, 0.05, 0.68, -3.8, 0.9, -4); f(M.white, 0.65, 0.9, 2, -5.5, 0, -2.6); f(M.dark, 0.68, 0.05, 2, -5.5, 0.9, -2.6);
  f(M.timber, 1.6, 0.9, 0.75, -3.5, 0, -1.9); f(M.white, 1.7, 0.06, 0.85, -3.5, 0.9, -1.9);
  // dining
  f(M.timber, 1.5, 0.08, 2.4, 0.5, 0.7, -2.2); f(M.dark, 0.12, 0.7, 1.8, 0.5, 0, -2.2);
  [-3, -2.2, -1.4].forEach((z) => [-0.55, 1.55].forEach((x) => { f(M.blue, 0.46, 0.44, 0.46, x, 0, z); f(M.blue, 0.08, 0.85, 0.46, x + (x < 0 ? -0.2 : 0.2), 0, z); }));
  // bedroom
  f(M.timber, 2, 0.3, 2.3, 4.4, 0, -2.9); f(M.white, 1.9, 0.26, 2.2, 4.4, 0.3, -2.9); f(M.blue, 1.92, 0.04, 1.3, 4.4, 0.56, -2.4); f(M.timber, 2.2, 1.1, 0.12, 4.4, 0, -4.1);
  f(M.soft, 0.7, 0.16, 0.4, 3.95, 0.56, -3.7); f(M.soft, 0.7, 0.16, 0.4, 4.85, 0.56, -3.7); f(M.timber, 0.5, 0.5, 0.45, 3.05, 0, -3.8); f(M.timber, 0.5, 0.5, 0.45, 5.6, 0, -3.8);
  // stair
  for (let i = 0; i < 8; i++) f(M.timber, 0.24, 0.3 * (i + 1), 1.5, 4 + i * 0.24, 0, 3.4);
  const lamp = new T.PointLight(0xffc27a, 0, 12, 1.4); lamp.position.set(-3.4, 2.8, 2.2); root.add(lamp);
  const lamp2 = new T.PointLight(0xffc27a, 0, 12, 1.4); lamp2.position.set(0.6, 2.8, -2.2); root.add(lamp2);

  // ---- Camera: radius, height angle, turn, target height for each stage
  const cams = [
    { r: 34, el: 89.5, az: 0, y: 0 }, { r: 40, el: 27, az: 38, y: 2.6 },
    { r: 38, el: 14, az: 28, y: 3 }, { r: 32, el: 57, az: 12, y: 0.6 }
  ];
  let aspect = 1;
  function place(p) {
    const i = Math.min(2, Math.floor(p)), t = ease(p - i), a = cams[i], b = cams[i + 1], mix = (k) => a[k] + (b[k] - a[k]) * t;
    const r = mix("r") * Math.max(1, 1.12 / aspect), el = mix("el") * Math.PI / 180, az = mix("az") * Math.PI / 180, y = mix("y");
    camera.position.set(r * Math.cos(el) * Math.sin(az), y + r * Math.sin(el), r * Math.cos(el) * Math.cos(az));
    camera.up.set(0, 1, 0);
    camera.lookAt(0, y, 0);
  }

  let p = -1, active = -1;
  function pose(v) {
    anims.forEach((fn) => fn(v));
    const fade = 1 - span(v, 1.05, 1.5);
    blue.opacity = 0.25 * (1 - span(v, 2, 2.4)) + 0.75 * fade; thin.opacity = 0.55 * fade;
    labelMats.forEach((m) => { m.opacity = 1 - span(v, 0.1, 0.4); });
    grid.material.opacity = 0.9 - 0.6 * span(v, 1, 2);
    plan.visible = blue.opacity > 0.01;
    M.grass.opacity = span(v, 1.5, 1.9);
    lawn.visible = M.grass.opacity > 0.01;
    const lift = ease(span(v, 2.08, 2.62));
    upper.position.y = lift * 16;
    upper.visible = lift < 0.995;
    lamp.intensity = lamp2.intensity = 26 * span(v, 2.6, 3);
    rooms.scale.y = 1 - 0.6 * span(v, 2.35, 2.8);
    place(v);
    const now = Math.round(v);
    if (now !== active) {
      active = now;
      marks.forEach((m, i) => m.classList.toggle("on", i <= now));
      steps.forEach((s, i) => s.classList.toggle("on", i === now));
    }
    renderer.render(scene, camera);
  }

  // Scroll position: each card reaching the reading line is one stage, with a short hold around it
  function target() {
    const mid = innerHeight * (matchMedia("(max-width: 60rem)").matches ? 0.86 : 0.5);
    const c = cards.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; });
    if (mid <= c[0]) return 0;
    for (let i = 0; i < c.length - 1; i++) if (mid < c[i + 1]) return i + span((mid - c[i]) / (c[i + 1] - c[i]), 0.12, 0.88);
    return c.length - 1;
  }
  let raf = 0, visible = true, last = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const t = target(), d = t - p;
    const next = p < 0 || Math.abs(d) < 0.0015 ? t : p + d * (1 - Math.exp(-dt * 9));
    if (next !== p) { p = next; pose(p); }
    if (p !== t) wake();
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(tick); }
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = aspect = w / h; camera.updateProjectionMatrix();
    if (p >= 0) pose(p);
    wake();
  }
  section.classList.add("live");
  addEventListener("scroll", wake, { passive: true });
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; wake(); }).observe(section);
  renderer.domElement.addEventListener("webglcontextlost", () => section.classList.remove("live"));
  size();
  p = target(); pose(p); // first frame without waiting for a scroll
}
