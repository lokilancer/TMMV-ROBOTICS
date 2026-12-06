// TMMV Robotics — decorative motion layer
// particle network, orbit rings, circuit dividers, parallax shapes, HUD corners
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NS = "http://www.w3.org/2000/svg";
  var isDark = function () { return document.body.classList.contains("theme-dark"); };

  /* ---------- 1. particle network (fixed, behind content) ---------- */
  (function particles() {
    var c = document.createElement("canvas");
    c.className = "deco-particles"; c.setAttribute("aria-hidden", "true");
    document.body.insertBefore(c, document.body.firstChild);
    var ctx = c.getContext("2d"); if (!ctx) return;
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), pts = [], mx = -999, my = -999;
    function seed() {
      var n = Math.max(34, Math.min(95, Math.round(W * H / 22000)));
      pts = [];
      for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28, r: Math.random() * 1.4 + .6, v: Math.random() < .25 });
    }
    function size() { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px"; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); seed(); }
    size(); addEventListener("resize", size);
    if (fine) addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    var LINK = 130;
    function frame() {
      requestAnimationFrame(frame);
      if (document.hidden) return;
      ctx.clearRect(0, 0, W, H);
      var dark = isDark(), base = dark ? "34,211,238" : "11,143,184", alt = dark ? "139,107,255" : "106,75,255", ga = dark ? 1 : .7;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        if (!reduced) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
          if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
          var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
          if (d2 < 16000) { var f = (1 - d2 / 16000) * .6; p.x += dx / Math.sqrt(d2 + 1) * f; p.y += dy / Math.sqrt(d2 + 1) * f; }
        }
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], ax = p.x - q.x, ay = p.y - q.y, d = ax * ax + ay * ay;
          if (d < LINK * LINK) {
            var a = (1 - Math.sqrt(d) / LINK) * .32 * ga;
            ctx.strokeStyle = "rgba(" + (p.v || q.v ? alt : base) + "," + a + ")"; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        ctx.fillStyle = "rgba(" + (p.v ? alt : base) + "," + .75 * ga + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
    }
    frame();
  })();

  /* ---------- 2. orbit rings around the hero panel ---------- */
  (function orbit() {
    var hero = $(".hero"), art = $(".hero-art"); if (!hero || !art) return;
    var wrap = document.createElement("div"); wrap.className = "hero-orbit"; wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = '<i class="ring r1"><b></b></i><i class="ring r2"><b></b><b class="b2"></b></i><i class="ring r3"><b></b></i><i class="ring r4"></i>';
    hero.appendChild(wrap);
    function place() {
      var h = hero.getBoundingClientRect(), a = art.getBoundingClientRect(); if (!a.width) return;
      var s = Math.max(a.width, a.height) * 1.32;
      wrap.style.width = wrap.style.height = s + "px";
      wrap.style.left = (a.left - h.left + a.width / 2 - s / 2) + "px";
      wrap.style.top = (a.top - h.top + a.height / 2 - s / 2) + "px";
    }
    place(); addEventListener("resize", place); setTimeout(place, 600); setTimeout(place, 2500);
    if (window.ResizeObserver) new ResizeObserver(place).observe(art);
  })();

  /* ---------- 3. circuit-trace dividers ---------- */
  (function dividers() {
    var spots = [".team-section", ".work-section", ".activity-section", ".closing-section"];
    var paths = [
      "M0 34H260l22-22H520l22 22H780l-22 22H980l22-22H1200",
      "M0 22H180l22 22H440l22-22H700l22 22H940l22-22H1200",
      "M0 40H320l22-24H600l22 24H860l22-24H1200"
    ];
    spots.forEach(function (sel, i) {
      var el = $(sel); if (!el || !el.parentNode) return;
      var d = paths[i % paths.length], svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "circuit-divider"); svg.setAttribute("viewBox", "0 0 1200 60"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
      var nodes = (d.match(/[0-9]+ ?[-0-9]*/g) || []).length; // decorative only
      svg.innerHTML = '<path class="cd-base" d="' + d + '"/><path class="cd-flow" d="' + d + '"/>' +
        '<circle cx="260" cy="34" r="4"/><circle cx="780" cy="34" r="4"/><circle cx="1000" cy="12" r="4"/>';
      el.parentNode.insertBefore(svg, el);
    });
  })();

  /* ---------- 4. floating shapes with scroll parallax ---------- */
  (function shapes() {
    var defs = {
      hex: '<svg viewBox="0 0 100 100"><polygon points="50,4 91,27 91,73 50,96 9,73 9,27" fill="none" stroke="currentColor" stroke-width="2"/><polygon points="50,24 74,38 74,62 50,76 26,62 26,38" fill="currentColor" opacity=".14"/></svg>',
      ring: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="5 7"/><circle cx="50" cy="50" r="28" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
      plus: '<svg viewBox="0 0 100 100"><path d="M50 10V90M10 50H90" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
      tri: '<svg viewBox="0 0 100 100"><polygon points="50,10 92,86 8,86" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
      chip: '<svg viewBox="0 0 100 100"><rect x="24" y="24" width="52" height="52" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><rect x="38" y="38" width="24" height="24" fill="currentColor" opacity=".25"/><path d="M36 24V10M50 24V10M64 24V10M36 90V76M50 90V76M64 90V76M24 36H10M24 50H10M24 64H10M90 36H76M90 50H76M90 64H76" stroke="currentColor" stroke-width="2"/></svg>'
    };
    var plan = [
      [".stats-section", [["hex", "6%", "-30px", 70, .10, "c"], ["plus", "93%", "60%", 34, .14, "v"]]],
      [".about-section", [["ring", "88%", "8%", 120, .08, "c"], ["tri", "4%", "70%", 56, .16, "v"]]],
      [".team-section", [["chip", "92%", "6%", 92, .12, "c"], ["hex", "2%", "58%", 84, .09, "v"], ["plus", "50%", "-18px", 30, .18, "c"]]],
      [".work-section", [["ring", "-3%", "10%", 140, .07, "v"], ["hex", "94%", "72%", 64, .13, "c"]]],
      [".activity-section", [["tri", "90%", "10%", 72, .11, "v"], ["chip", "3%", "74%", 70, .10, "c"]]],
      [".closing-section", [["hex", "8%", "20%", 110, .08, "c"], ["ring", "84%", "58%", 130, .06, "v"]]]
    ];
    var items = [];
    plan.forEach(function (p) {
      var sec = $(p[0]); if (!sec) return;
      if (getComputedStyle(sec).position === "static") sec.style.position = "relative";
      p[1].forEach(function (s, k) {
        var d = document.createElement("div");
        d.className = "deco-shape " + (s[5] === "v" ? "is-violet" : "is-cyan");
        d.style.cssText = "left:" + s[1] + ";top:" + s[2] + ";width:" + s[3] + "px;height:" + s[3] + "px";
        d.innerHTML = '<span style="animation-delay:' + (-k * 3.1) + 's">' + defs[s[0]] + '</span>';
        d.setAttribute("aria-hidden", "true");
        sec.appendChild(d); items.push({ el: d, sec: sec, speed: s[4] * (k % 2 ? -1 : 1) });
      });
    });
    var tick = false;
    function par() {
      tick = false; if (reduced) return;
      var vh = innerHeight;
      items.forEach(function (it) {
        var r = it.sec.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
        var off = (r.top + r.height / 2 - vh / 2) * it.speed * 2.2;
        it.el.style.transform = "translate3d(0," + off.toFixed(1) + "px,0)";
      });
    }
    addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(par); } }, { passive: true }); par();
  })();

  /* ---------- 5. HUD corner brackets on cards ---------- */
  $$(".member-card,.work-item,.activity-card,.stat").forEach(function (el) {
    var s = document.createElement("span"); s.className = "hud-c"; s.setAttribute("aria-hidden", "true"); el.appendChild(s);
  });

  /* ---------- 6. second ticker, opposite direction ---------- */
  (function ticker() {
    var m = $(".marquee"); if (!m) return;
    var c = m.cloneNode(true); c.classList.add("marquee-rev"); c.setAttribute("aria-hidden", "true");
    var t = $(".marquee-track", c);
    if (t) t.innerHTML = t.innerHTML.split("✳").reverse().join("✳");
    m.parentNode.insertBefore(c, m.nextSibling);
  })();

  /* ---------- 7. cursor ring ---------- */
  if (fine && !reduced) {
    var ring = document.createElement("div"); ring.className = "cursor-ring"; ring.setAttribute("aria-hidden", "true"); document.body.appendChild(ring);
    var rx = 0, ry = 0, tx = 0, ty = 0, started = false;
    addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; if (!started) { started = true; rx = tx; ry = ty; ring.style.opacity = 1; } }, { passive: true });
    document.addEventListener("pointerover", function (e) { ring.classList.toggle("is-active", !!e.target.closest("a,button,.tilt,select,canvas")); });
    (function loop() { rx += (tx - rx) * .18; ry += (ty - ry) * .18; ring.style.transform = "translate(" + (rx - 17) + "px," + (ry - 17) + "px)"; requestAnimationFrame(loop); })();
  }
})();
