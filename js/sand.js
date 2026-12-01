/* Sand in the home hero: grains fall and settle into low dunes along its base.
   The pointer pushes them aside and they settle again. Nothing runs once they are at rest. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero");
  if (!hero) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.createElement("canvas");
  canvas.className = "sand";
  canvas.setAttribute("aria-hidden", "true");
  hero.prepend(canvas);
  var ctx = canvas.getContext("2d");
  var colours = ["#b4c1f5", "#c3cdf2", "#9fb0f3", "#c9cfdb"];
  var grains = [], w = 0, h = 0, raf = 0, last = 0, clock = 0, visible = true;
  var mouse = { x: -999, y: -999 };

  // Points in two low dunes along the bottom of the hero
  function outline() {
    var pts = [], count = Math.round(Math.min(1500, w * 1.05));
    for (var j = 0; j < count; j++) {
      var u = Math.random();
      var dune = 7 + 24 * Math.pow(Math.sin(u * Math.PI * 1.15 + 0.35), 2) * (0.55 + 0.45 * Math.cos(u * 9));
      pts.push([u * w, h - 1 - Math.pow(Math.random(), 1.6) * Math.max(5, dune)]);
    }
    return pts;
  }
  function build(first) {
    w = hero.clientWidth; h = hero.clientHeight;
    var d = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * d; canvas.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    grains = outline().map(function (p) {
      var fall = first && !still;
      return { tx: p[0], ty: p[1], x: fall ? p[0] + (Math.random() - 0.5) * 120 : p[0], y: fall ? -10 - Math.random() * 60 : p[1], vx: 0, vy: 0,
        wait: fall ? Math.random() * 1.1 + (1 - p[1] / h) * 0.7 : 0, s: 0.9 + Math.random() * 1.1, c: colours[Math.random() * colours.length | 0] };
    });
    clock = 0;
    if (still || !first) draw(); else wake();
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < grains.length; i++) {
      var g = grains[i];
      if (g.wait > clock) continue;
      ctx.fillStyle = g.c;
      ctx.fillRect(g.x, g.y, g.s, g.s);
    }
  }
  function tick(t) {
    raf = 0;
    var dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t; clock += dt;
    var busy = false;
    for (var i = 0; i < grains.length; i++) {
      var g = grains[i];
      if (g.wait > clock) { busy = true; continue; }
      var dx = g.tx - g.x, dy = g.ty - g.y, mx = g.x - mouse.x, my = g.y - mouse.y, m = mx * mx + my * my;
      if (m < 4900 && m > 0.1) { var f = (1 - Math.sqrt(m) / 70) * 1500 / Math.sqrt(m); g.vx += mx * f * dt; g.vy += my * f * dt; }
      g.vx += dx * 26 * dt; g.vy += dy * 26 * dt;
      var drag = Math.exp(-dt * 7.5); g.vx *= drag; g.vy *= drag;
      g.x += g.vx * dt; g.y += g.vy * dt;
      if (Math.abs(dx) + Math.abs(dy) > 0.4 || Math.abs(g.vx) + Math.abs(g.vy) > 1.5) busy = true;
    }
    draw();
    if (busy) wake();
  }
  function wake() { if (!raf && visible && !still) raf = requestAnimationFrame(tick); }
  hero.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    var o = hero.getBoundingClientRect();
    mouse.x = e.clientX - o.left; mouse.y = e.clientY - o.top;
    wake();
  });
  hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; wake(); });
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; wake(); }).observe(hero);

  var ready = false, lastW = 0, lastH = 0;
  function begin() {
    if (ready) return;
    ready = true; lastW = hero.clientWidth; lastH = hero.clientHeight;
    build(true);
    new ResizeObserver(function () {
      if (hero.clientWidth === lastW && Math.abs(hero.clientHeight - lastH) < 2) return;
      lastW = hero.clientWidth; lastH = hero.clientHeight;
      build(false);
    }).observe(hero);
  }
  // after the fonts settle, and after the intro if it is playing
  var delay = document.documentElement.classList.contains("intro") ? 1500 : 0;
  var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  fonts.then(function () { setTimeout(begin, delay); });
  setTimeout(begin, 3500);
})();
