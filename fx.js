// TMMV Robotics — page effects: scroll progress, cursor glow, tilt, counters, reveals, scroll-spy
(function () {
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // scroll progress + header state + scroll spy
  var bar = $("#scrollProgress"), header = $(".site-header");
  var links = $$(".nav-links a[href^='#']");
  var sections = links.map(function (a) { return $(a.getAttribute("href")); });
  var ticking = false;
  function onScroll() {
    ticking = false;
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? h.scrollTop / max : 0) + ")";
    if (header) header.classList.toggle("is-scrolled", h.scrollTop > 24);
    var y = h.scrollTop + 160, cur = -1;
    sections.forEach(function (s, i) { if (s && s.offsetTop <= y) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle("is-active", i === cur); });
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // cursor glow
  var glow = $("#cursorGlow");
  if (glow && fine && !reduced) {
    var gx = 0, gy = 0, tx = 0, ty = 0, on = false;
    window.addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; if (!on) { on = true; glow.style.opacity = 1; gx = tx; gy = ty; } }, { passive: true });
    (function loop() { gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12; glow.style.transform = "translate(" + (gx - 260) + "px," + (gy - 260) + "px)"; requestAnimationFrame(loop); })();
  } else if (glow) { glow.remove(); }

  // card tilt + spotlight
  if (fine && !reduced) {
    $$(".member-card,.work-item,.activity-card,.stat").forEach(function (el) {
      el.classList.add("tilt");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", (x * 100) + "%"); el.style.setProperty("--my", (y * 100) + "%");
        el.style.setProperty("--ry", ((x - 0.5) * 8).toFixed(2) + "deg"); el.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
      });
      el.addEventListener("pointerleave", function () { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }

  // reveal on scroll (content stays visible if JS/observer fails)
  var targets = $$(".section-heading,.about-columns,.values-row,.team-heading,.member-card,.work-item,.activity-card,.closing-inner,.stat,.section-main>h2,.section-main>.eyebrow");
  if ("IntersectionObserver" in window && !reduced) {
    targets.forEach(function (el, i) { el.classList.add("fx"); el.style.setProperty("--d", ((i % 4) * 90) + "ms"); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("fx-in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (el) { io.observe(el); });
    setTimeout(function () { targets.forEach(function (el) { el.classList.add("fx-in"); }); }, 6000); // safety net
  }

  // counters
  function count(el) {
    var end = parseInt(el.dataset.count, 10) || 0, t0 = null, dur = 1400;
    if (reduced) { el.textContent = end; return; }
    function step(t) { if (t0 === null) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(end * e); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  var counters = $$("[data-count]");
  if ("IntersectionObserver" in window) {
    var co = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { count(e.target); co.unobserve(e.target); } }); }, { threshold: 0.6 });
    counters.forEach(function (c) { co.observe(c); });
  } else counters.forEach(function (c) { c.textContent = c.dataset.count; });
})();
