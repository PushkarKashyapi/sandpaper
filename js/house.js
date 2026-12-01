/* Scroll-driven house on the home page: plan, structure, exterior, interior.
   Loads Three.js only when the section is close. If WebGL or the library is unavailable,
   or the visitor prefers reduced motion, the section stays as four plain steps with pictures. */
import { THREE_URL, hasWebGL, makeRenderer, buildHouse, ease, span } from "./house-model.js";
const section = document.querySelector(".build");

if (section && !matchMedia("(prefers-reduced-motion: reduce)").matches && hasWebGL()) {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    import(THREE_URL).then(start).catch((err) => console.warn("House view not loaded:", err));
  }, { rootMargin: "1200px 0px" });
  io.observe(section);
}

function start(T) {
  const stage = section.querySelector(".build-stage");
  const steps = [...section.querySelectorAll(".build-step")];
  const cards = steps.map((s) => s.querySelector(".build-card"));
  const marks = [...section.querySelectorAll(".build-progress li")];
  const renderer = makeRenderer(T, stage);
  const model = buildHouse(T), { scene, camera } = model;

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
    model.apply(v);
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
