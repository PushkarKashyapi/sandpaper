/* Home hero: one house, drawn on the left of the line and built on the right.
   The line follows the cursor, and the house turns a little with it. On touch screens
   and keyboards the line is a slider. Without WebGL a picture is shown instead. */
import { THREE_URL, hasWebGL, makeRenderer, buildHouse, clamp, ease } from "./house-model.js";

const hero = document.querySelector(".hero");
const media = hero && hero.querySelector(".hero-media");
if (media) {
  if (hasWebGL()) import(THREE_URL).then(start).catch(picture);
  else picture();
}

function picture() {
  media.classList.remove("live");
  media.querySelectorAll("canvas").forEach((c) => c.remove());
  if (media.querySelector("img")) return;
  const img = new Image(1500, 1000);
  img.src = "images/exterior-render.webp";
  img.alt = "Exterior of a three-storey house at dusk";
  media.prepend(img);
}

function start(T) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const range = media.querySelector("input");
  const renderer = makeRenderer(T, media);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.setAttribute("aria-hidden", "true");
  const { scene, camera, apply, parts } = buildHouse(T);
  apply(2);
  parts.grid.visible = parts.plan.visible = false;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true; // the house itself does not move

  // ---- Drawing: paper-coloured faces hide what is behind, then the edges go on top
  const paper = new T.MeshBasicMaterial({ color: 0xf2f2f2, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const drawing = new T.Scene();
  const pts = [], edges = new Map(), v = new T.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverseVisible((o) => {
    if (!o.isMesh || o === parts.shadow) return;
    if (!edges.has(o.geometry)) edges.set(o.geometry, new T.EdgesGeometry(o.geometry, 8).attributes.position);
    const e = edges.get(o.geometry);
    for (let i = 0; i < e.count; i++) { v.fromBufferAttribute(e, i).applyMatrix4(o.matrixWorld); pts.push(v.x, v.y, v.z); }
  });
  const addLines = (arr, color, opacity) => {
    const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(arr, 3));
    const l = new T.LineSegments(g, new T.LineBasicMaterial({ color, transparent: true, opacity, toneMapped: false }));
    l.frustumCulled = false;
    drawing.add(l);
    return l;
  };
  const house = addLines(pts, 0x2f55f0, 0.85);

  // Construction and dimension lines in metres
  const d = [], D = (...a) => d.push(...a), top = 6.9;
  const tick = (x, y, z) => D(x - 0.2, y - 0.2, z, x + 0.2, y + 0.2, z);
  D(-6.2, 8.6, 4.9, 6.2, 8.6, 4.9); D(-6.2, 0, 4.9, -6.2, 9.4, 4.9); D(6.2, 0, 4.9, 6.2, 9.4, 4.9); D(2.6, top, 4.9, 2.6, 9.4, 4.9);
  [-6.2, 2.6, 6.2].forEach((x) => tick(x, 8.6, 4.9));
  D(-8, 0, 4.9, -8, top, 4.9); D(-8.8, top, 4.9, 4, top, 4.9); D(-8.8, 3.6, 4.9, 8, 3.6, 4.9); D(-8.8, 0, 4.9, 8, 0, 4.9);
  [0, 3.6, top].forEach((y) => tick(-8, y, 4.9));
  const dims = addLines(d, 0x64708a, 0.7);
  const labels = [];
  [["8.80 m", -1.8, 9, 0.62], ["3.60 m", 4.4, 9, 0.62], ["3.30 m", -9.2, 5.2, 0.62], ["3.60 m", -9.2, 1.8, 0.62]].forEach(([text, x, y, size]) => {
    const c = document.createElement("canvas"); c.width = 384; c.height = 96;
    const g = c.getContext("2d");
    g.font = "600 60px Archivo, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#475569";
    g.fillText(text, 192, 50);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const m = new T.Mesh(new T.PlaneGeometry(size * 4, size), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.set(x, y, 4.9);
    drawing.add(m); labels.push(m);
  });

  // ---- State: split is the line (0 to 1), draw is how much of the drawing is on the page
  const now = { split: 1, az: 30, el: 11, draw: still ? 1 : 0 };
  const goal = { split: 0.5, az: 30, el: 11 };
  const total = pts.length / 3;
  let w = 0, h = 0, aspect = 1, raf = 0, last = 0, visible = true, began = 0, taken = false;
  if (still) now.split = 0.5;

  function draw() {
    const el = now.el * Math.PI / 180, az = now.az * Math.PI / 180, r = 37 * Math.max(1, 1.34 / aspect), y = 3.7;
    camera.position.set(r * Math.cos(el) * Math.sin(az), y + r * Math.sin(el), r * Math.cos(el) * Math.cos(az));
    camera.lookAt(-0.2, y, 0);
    const cut = Math.round(w * now.split);
    renderer.autoClear = false;
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    if (cut > 0) {
      renderer.setScissor(0, 0, cut, h);
      house.geometry.setDrawRange(0, Math.floor(total * now.draw / 2) * 2);
      const k = clamp((now.draw - 0.75) * 4);
      dims.material.opacity = 0.7 * k;
      labels.forEach((m) => { m.material.opacity = k; });
      const shown = parts.shadow.visible;
      parts.shadow.visible = false;
      scene.overrideMaterial = paper;
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      parts.shadow.visible = shown;
      renderer.render(drawing, camera);
    }
    if (cut < w) {
      renderer.setScissor(cut, 0, w - cut, h);
      renderer.clearDepth();
      renderer.render(scene, camera);
    }
    media.classList.toggle("ready", taken || now.split < 0.97);
    media.style.setProperty("--split", (now.split * 100).toFixed(2) + "%");
  }
  function frame(t) {
    raf = 0;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    let moving = false;
    if (now.draw < 1) { // opening: the drawing appears, then the line sweeps in
      if (!began) began = t;
      now.draw = ease(clamp((t - began) / 1500));
      moving = true;
    }
    const k = still ? 1 : 1 - Math.exp(-dt * (taken ? 8 : 3));
    if (now.draw > 0.9) Object.keys(goal).forEach((n) => {
      const diff = goal[n] - now[n];
      if (Math.abs(diff) < (n === "split" ? 0.0005 : 0.01)) now[n] = goal[n];
      else { now[n] += diff * k; moving = true; }
    });
    draw();
    if (moving) wake();
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  function setSplit(s) {
    taken = true;
    goal.split = clamp(s, 0, 1);
    range.value = Math.round(goal.split * 100);
    wake();
  }

  // Cursor: anywhere in the hero turns the house, over the picture it moves the line
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const r = hero.getBoundingClientRect(), m = media.getBoundingClientRect();
    if (!still) {
      goal.az = 30 + ((e.clientX - r.left) / r.width - 0.5) * 30;
      goal.el = 11 + ((e.clientY - r.top) / r.height - 0.5) * 12;
    }
    if (e.clientX >= m.left && e.clientY >= m.top && e.clientY <= m.bottom) setSplit((e.clientX - m.left) / m.width);
    wake();
  });
  hero.addEventListener("pointerleave", () => { goal.az = 30; goal.el = 11; if (taken) setSplit(0.5); wake(); });
  range.addEventListener("input", () => {
    if (!still) goal.az = 30 + (range.value / 100 - 0.5) * 24;
    setSplit(range.value / 100);
  });

  function size() {
    w = media.clientWidth; h = media.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = aspect = w / h; camera.updateProjectionMatrix();
    draw();
    wake();
  }
  renderer.domElement.addEventListener("webglcontextlost", picture);
  function begin() {
    media.classList.add("live");
    new ResizeObserver(size).observe(media);
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; wake(); }).observe(media);
    size();
  }
  // let the first-visit intro finish before drawing
  setTimeout(begin, document.documentElement.classList.contains("intro") ? 1500 : 0);
}
