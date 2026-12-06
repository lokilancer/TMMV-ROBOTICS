// TMMV Robotics — hero 3D animation (three.js)
// A wireframe robot car that explodes into parts, re-assembles, then scans.
(function () {
  "use strict";
  var host = document.querySelector(".art-stage");
  var panel = document.querySelector(".hero-art");
  if (!host || !panel || typeof THREE === "undefined") return;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch (e) { return; } // no WebGL: the CSS exploded-view stays as the fallback
  if (!renderer.getContext()) return;

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CYAN = 0x22d3ee, VIOLET = 0x8b6bff, NAVY = 0x07142b;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  var canvas = renderer.domElement;
  canvas.className = "hero3d-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  panel.classList.add("has-3d");

  var caption = document.createElement("div");
  caption.className = "hero3d-caption";
  caption.innerHTML = '<span class="hero3d-dot"></span><span id="hero3dState">INITIALISING</span>';
  host.appendChild(caption);
  var hint = document.createElement("div");
  hint.className = "hero3d-hint";
  hint.textContent = "DRAG TO ROTATE";
  host.appendChild(hint);
  var stateEl = caption.querySelector("#hero3dState");

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(7.6, 5.4, 8.4);
  camera.lookAt(0, 0.9, 0);

  // ---------- floor ----------
  var floor = new THREE.Group();
  var grid = new THREE.GridHelper(16, 32, CYAN, CYAN);
  grid.material.transparent = true;
  grid.material.opacity = 0.16;
  grid.position.y = -0.62;
  floor.add(grid);
  var ringMat = function (o) { return new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false }); };
  var ring = new THREE.Mesh(new THREE.RingGeometry(3.05, 3.1, 96), ringMat(0.55));
  ring.rotation.x = -Math.PI / 2; ring.position.y = -0.6; floor.add(ring);
  var pulse = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 96), ringMat(0.5));
  pulse.rotation.x = -Math.PI / 2; pulse.position.y = -0.59; floor.add(pulse);
  scene.add(floor);

  // ---------- robot parts ----------
  var car = new THREE.Group();
  scene.add(car);
  var parts = [];

  function makePart(geom, pos, explode, color, delay, opts) {
    opts = opts || {};
    var g = new THREE.Group();
    var fill = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: opts.fill || NAVY, transparent: true, opacity: opts.fillOpacity == null ? 0.78 : opts.fillOpacity }));
    var edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom, 25), new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.95 }));
    g.add(fill); g.add(edges);
    if (opts.rot) g.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
    car.add(g);
    var p = { g: g, home: new THREE.Vector3(pos[0], pos[1], pos[2]), away: new THREE.Vector3(pos[0] + explode[0], pos[1] + explode[1], pos[2] + explode[2]), delay: delay, edges: edges, fill: fill };
    parts.push(p);
    return p;
  }

  // chassis + deck
  makePart(new THREE.BoxGeometry(4.2, 0.36, 2.1), [0, 0.45, 0], [0, -1.1, 0], CYAN, 0.0);
  makePart(new THREE.BoxGeometry(3.7, 0.12, 1.75), [0, 0.8, 0], [0, 0.9, 0], VIOLET, 0.15);
  // wheels
  var wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.42, 18);
  var wx = [-1.35, 1.35];
  wx.forEach(function (x, i) {
    makePart(wheelGeo, [x, 0.0, 1.32], [0, 0, 1.7], CYAN, 0.05 + i * 0.05, { rot: [Math.PI / 2, 0, 0], fillOpacity: 0.9 });
    makePart(wheelGeo, [x, 0.0, -1.32], [0, 0, -1.7], CYAN, 0.1 + i * 0.05, { rot: [Math.PI / 2, 0, 0], fillOpacity: 0.9 });
  });
  // ESP32 controller (green-cyan) with chip
  var esp = makePart(new THREE.BoxGeometry(1.5, 0.1, 0.8), [-0.2, 0.93, 0], [0, 2.3, 0], 0x34e0a1, 0.3, { fill: 0x06251f });
  var chip = makePart(new THREE.BoxGeometry(0.5, 0.08, 0.5), [-0.2, 1.02, 0], [0, 3.1, 0], 0xc4b5ff, 0.38, { fill: 0x1a1450 });
  // battery pack
  makePart(new THREE.BoxGeometry(1.6, 0.4, 0.8), [0.95, 0.45 - 0.0, 0.0], [0.0, -2.3, 0], VIOLET, 0.2, { fill: 0x120d3a });
  // distance sensor bar at the front + two eyes
  makePart(new THREE.BoxGeometry(0.28, 0.4, 1.4), [2.05, 0.82, 0], [1.9, 0.6, 0], CYAN, 0.45);
  var eyeGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.3, 14);
  var eyeL = makePart(eyeGeo, [2.2, 0.82, 0.38], [2.5, 0.9, 0], 0xffffff, 0.55, { rot: [0, 0, Math.PI / 2], fill: CYAN, fillOpacity: 0.9 });
  var eyeR = makePart(eyeGeo, [2.2, 0.82, -0.38], [2.5, 0.9, 0], 0xffffff, 0.6, { rot: [0, 0, Math.PI / 2], fill: CYAN, fillOpacity: 0.9 });
  // antenna
  makePart(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), [-1.3, 1.35, 0.55], [0, 2.2, 0], 0xc4b5ff, 0.5, { fillOpacity: 1 });
  var tip = makePart(new THREE.SphereGeometry(0.1, 10, 8), [-1.3, 1.85, 0.55], [0, 2.7, 0], 0xff5fa2, 0.58, { fill: 0xff5fa2, fillOpacity: 1 });

  // scan beam (cone from the sensor)
  var beamGeo = new THREE.ConeGeometry(1.9, 4.2, 28, 1, true);
  beamGeo.rotateZ(Math.PI / 2);
  beamGeo.translate(2.1, 0, 0);
  var beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.set(2.2, 0.82, 0);
    var beamWire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.ConeGeometry(1.9, 4.2, 12, 1, true)), new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0 }));
  beamWire.geometry.rotateZ(Math.PI / 2); beamWire.geometry.translate(2.1, 0, 0);
  beamWire.position.copy(beam.position);
  car.add(beam); car.add(beamWire);
  beam.visible = false; beamWire.visible = false;

  // floating particles
  var N = 70, pos = new Float32Array(N * 3), seeds = [];
  for (var i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 11; pos[i * 3 + 1] = Math.random() * 5 - 0.5; pos[i * 3 + 2] = (Math.random() - 0.5) * 11;
    seeds.push(Math.random() * 6.28);
  }
  var pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  var dots = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: CYAN, size: 0.05, transparent: true, opacity: 0.7, depthWrite: false }));
  scene.add(dots);

  // ---------- timeline ----------
  // seconds: 0-1.6 exploded, 1.6-4.4 assemble, 4.4-9 assembled + scan, 9-10.8 disassemble
  var LOOP = 10.8;
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function explodeAt(t) {
    if (t < 1.6) return 1;
    if (t < 4.4) return 1 - (t - 1.6) / 2.8;
    if (t < 9) return 0;
    return (t - 9) / 1.8;
  }
  function stateAt(t) {
    if (t < 1.6) return "COMPONENTS / EXPLODED";
    if (t < 4.4) return "ASSEMBLING...";
    if (t < 6) return "SYSTEM ONLINE";
    if (t < 9) return "SCANNING AREA";
    return "DISASSEMBLING...";
  }

  // ---------- interaction ----------
  var yaw = 0.0, yawVel = 0, dragging = false, lastX = 0, tiltTarget = 0, tilt = 0;
  canvas.style.touchAction = "pan-y";
  canvas.addEventListener("pointerdown", function (e) { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); hint.style.opacity = 0; });
  canvas.addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect();
    tiltTarget = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
    if (!dragging) return;
    yawVel = (e.clientX - lastX) * 0.01; yaw += yawVel; lastX = e.clientX;
  });
  function endDrag() { dragging = false; }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("pointerleave", function () { tiltTarget = 0; });

  // ---------- sizing / loop ----------
  function resize() {
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    camera.aspect = w / h;
    camera.position.set(7.6, 5.4, 8.4);
    var s = Math.max(1, 1.18 / Math.min(1.18, w / h * 1.18)); // pull back on narrow stages
    camera.position.multiplyScalar(s);
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
  resize();

  var visible = true;
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: 0.01 }).observe(host);

  var clock = new THREE.Clock(), lastState = "";
  function frame() {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) { clock.getDelta(); return; }
    var dt = clock.getDelta();
    var T = reduced ? 5 : (clock.elapsedTime % LOOP);
    var e = explodeAt(T);

    parts.forEach(function (p) {
      var local = ease(clamp((e - p.delay * 0.35) / 0.65));
      p.g.position.lerpVectors(p.home, p.away, local);
      var o = 0.55 + 0.45 * (1 - local * 0.35);
      p.edges.material.opacity = o;
    });
    // slow idle bob while exploded
    car.position.y = Math.sin(clock.elapsedTime * 1.6) * 0.06 * (0.4 + e);

    // beam
    var scanOn = T >= 4.6 && T < 8.8 && !reduced;
    beam.visible = beamWire.visible = scanOn || reduced;
    if (beam.visible) {
      var sweep = reduced ? 0 : Math.sin((T - 4.6) * 2.2) * 0.45;
      beam.rotation.y = beamWire.rotation.y = sweep;
      var a = reduced ? 0.12 : 0.1 + 0.07 * Math.sin(T * 8);
      beam.material.opacity = a; beamWire.material.opacity = 0.4;
    }
    // eye + antenna glow
    var glow = 0.55 + 0.45 * Math.sin(clock.elapsedTime * 5);
    eyeL.fill.material.color.setHex(CYAN).multiplyScalar(0.6 + glow * 0.8);
    eyeR.fill.material.color.setHex(CYAN).multiplyScalar(0.6 + glow * 0.8);
    tip.fill.material.opacity = 0.5 + glow * 0.5;

    // floor pulse
    var pt = (clock.elapsedTime * 0.45) % 1;
    pulse.scale.setScalar(0.4 + pt * 3.2); pulse.material.opacity = 0.45 * (1 - pt);

    // camera orbit
    if (!dragging) { yaw += reduced ? 0 : (0.0032 + yawVel); yawVel *= 0.94; }
    tilt += (tiltTarget - tilt) * 0.06;
    var sc = reduced ? 0 : Math.min(window.scrollY || 0, 1100); // scroll-driven: the robot turns and pulls back as you scroll
    car.rotation.y = yaw + sc * 0.0034; floor.rotation.y = (yaw + sc * 0.0034) * 0.5; dots.rotation.y = yaw * 0.3 + sc * 0.0012;
    car.scale.setScalar(1 - Math.min(sc / 1100, 1) * 0.18);
    camera.position.y = 5.4 * (1 + tilt);
    camera.lookAt(0, 0.9, 0);

    // particles drift
    var pa = pGeo.attributes.position;
    for (var i = 0; i < N; i++) { pa.array[i * 3 + 1] += Math.sin(clock.elapsedTime + seeds[i]) * 0.002; }
    pa.needsUpdate = true;

    var st = stateAt(T);
    if (st !== lastState) { stateEl.textContent = st; lastState = st; }
    renderer.render(scene, camera);
  }
  frame();
})();
