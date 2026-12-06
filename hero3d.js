// TMMV Robotics — hero 3D animation (three.js)
// A wireframe robot car that explodes into parts, re-assembles, scans, then renders into a realistic car.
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


  // ---------- realistic 3D car (procedural, PBR) ----------
  renderer.localClippingEnabled = true;
  var real = new THREE.Group();
  scene.add(real);

  // studio environment for reflections: soft boxes + brand-coloured strips
  var envTex = (function () {
    var es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ color: 0x1b3d70, side: THREE.BackSide })));
    function panel(w, h, x, y, z, c, k) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m);
    }
    panel(26, 16, 0, 22, 0, 0xffffff, 4.5);      // overhead softbox
    panel(4, 22, -24, 6, 6, 0x22d3ee, 5);        // cyan strip
    panel(4, 22, 24, 6, -8, 0x8b6bff, 5);        // violet strip
    panel(18, 5, 0, 5, 26, 0xbfeaff, 2);         // front fill
    panel(14, 3, 0, 1, -26, 0xff4fa3, 2.2);      // pink kicker
    var pm = new THREE.PMREMGenerator(renderer);
    var t = pm.fromScene(es, 0.03).texture; pm.dispose(); return t;
  })();

  var paint = new THREE.MeshPhysicalMaterial({ color: 0x14b4d6, metalness: 0.72, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, envMap: envTex, envMapIntensity: 1.9 });
  var glassMat = new THREE.MeshPhysicalMaterial({ color: 0x050b16, metalness: 0.95, roughness: 0.04, clearcoat: 1, envMap: envTex, envMapIntensity: 1.8 });
  var tireMat = new THREE.MeshStandardMaterial({ color: 0x0a0b10, roughness: 0.85, metalness: 0.1, envMap: envTex, envMapIntensity: 0.3 });
  var rimMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f2, roughness: 0.2, metalness: 0.9, envMap: envTex, envMapIntensity: 3.2 });
  var trimMat = new THREE.MeshStandardMaterial({ color: 0x06080d, roughness: 0.6, metalness: 0.4, envMap: envTex, envMapIntensity: 0.5 });

  // body: side profile extruded across the width
  var bs = new THREE.Shape();
  bs.moveTo(-2.15, 0.32); bs.lineTo(2.1, 0.32);
  bs.quadraticCurveTo(2.3, 0.34, 2.3, 0.52);
  bs.quadraticCurveTo(2.3, 0.7, 2.05, 0.75);
  bs.lineTo(1.02, 0.83);
  bs.quadraticCurveTo(0.6, 0.9, 0.2, 1.2);
  bs.quadraticCurveTo(-0.3, 1.3, -0.8, 1.17);
  bs.quadraticCurveTo(-1.4, 1.0, -1.85, 0.84);
  bs.lineTo(-2.1, 0.82);
  bs.quadraticCurveTo(-2.27, 0.8, -2.27, 0.6);
  bs.lineTo(-2.27, 0.45);
  bs.quadraticCurveTo(-2.27, 0.32, -2.15, 0.32);
  var bodyGeo = new THREE.ExtrudeGeometry(bs, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.13, bevelSegments: 6, curveSegments: 28 });
  bodyGeo.translate(0, 0, -0.75);
  real.add(new THREE.Mesh(bodyGeo, paint));

  // glass canopy (slightly proud of the roof/screens) + side windows poking through the doors
  var gs = new THREE.Shape();
  gs.moveTo(1.0, 0.85); gs.quadraticCurveTo(0.6, 0.92, 0.2, 1.215);
  gs.quadraticCurveTo(-0.3, 1.315, -0.8, 1.185);
  gs.quadraticCurveTo(-1.4, 1.02, -1.72, 0.88); gs.lineTo(-1.6, 0.85); gs.lineTo(1.0, 0.85);
  var canopy = new THREE.Mesh(new THREE.ExtrudeGeometry(gs, { depth: 1.34, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 20 }), glassMat);
  canopy.geometry.translate(0, 0, -0.67); canopy.position.y = 0.012; real.add(canopy);
  var ws = new THREE.Shape();
  ws.moveTo(0.92, 0.88); ws.lineTo(0.24, 1.14); ws.quadraticCurveTo(-0.3, 1.24, -0.76, 1.12); ws.lineTo(-1.5, 0.9); ws.lineTo(0.92, 0.88);
  var sideWin = new THREE.Mesh(new THREE.ExtrudeGeometry(ws, { depth: 1.98, bevelEnabled: false }), glassMat);
  sideWin.geometry.translate(0, 0, -0.99); real.add(sideWin);

  // lower skirt, splitter and diffuser
  var skirt = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.07, 1.95), trimMat); skirt.position.set(0, 0.3, 0); real.add(skirt);
  var splitter = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 1.9), trimMat); splitter.position.set(2.2, 0.31, 0); real.add(splitter);
  var diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 1.6), trimMat); diffuser.position.set(-2.2, 0.36, 0); real.add(diffuser);
  // rear spoiler
  var spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 1.7), paint); spoiler.position.set(-2.12, 1.0, 0); real.add(spoiler);
  [-0.55, 0.55].forEach(function (z) { var st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.05), trimMat); st.position.set(-2.1, 0.9, z); real.add(st); });

  // wheels
  var wheels = [];
  [[1.38, 0.92], [1.38, -0.92], [-1.38, 0.92], [-1.38, -0.92]].forEach(function (w) {
    var g = new THREE.Group();
    var arch = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 32), trimMat);
    arch.rotation.x = Math.PI / 2; arch.position.z = w[1] > 0 ? -0.025 : 0.025; // dark wheel-well disc, does not spin
    var spin = new THREE.Group();
    spin.add(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.14, 18, 40), tireMat));
    var rim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 32), rimMat); rim.rotation.x = Math.PI / 2; spin.add(rim);
    for (var i = 0; i < 5; i++) {
      var sp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.075, 0.06), trimMat);
      sp.position.z = w[1] > 0 ? 0.075 : -0.075; sp.rotation.z = i * Math.PI / 5; spin.add(sp);
    }
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 16), new THREE.MeshBasicMaterial({ color: CYAN })); cap.rotation.x = Math.PI / 2; spin.add(cap);
    var ringAcc = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 8, 40), new THREE.MeshBasicMaterial({ color: CYAN })); ringAcc.position.z = w[1] > 0 ? 0.08 : -0.08; spin.add(ringAcc);
    g.add(arch); g.add(spin); g.position.set(w[0], 0.45, w[1] > 0 ? 0.93 : -0.93);
    real.add(g); wheels.push(spin);
  });

  // lights
  var lightMat = new THREE.MeshBasicMaterial({ color: 0xe9fdff });
  var drlMat = new THREE.MeshBasicMaterial({ color: CYAN });
  var tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
  [-0.6, 0.6].forEach(function (z) {
    var h = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.38), lightMat); h.position.set(2.31, 0.58, z); real.add(h);
  });
  var drl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 1.45), drlMat); drl.position.set(2.32, 0.51, 0); real.add(drl);
  var tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 1.5), tailMat); tail.position.set(-2.29, 0.68, 0); real.add(tail);
  var beamsReal = [];
  [-0.6, 0.6].forEach(function (z) {
    var g = new THREE.ConeGeometry(0.5, 2.8, 24, 1, true); g.rotateZ(Math.PI / 2); g.translate(1.4, 0, 0);
    var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(2.32, 0.58, z); m.rotation.z = -0.07; real.add(m); beamsReal.push(m);
  });

  // soft contact shadow
  var shadowCv = document.createElement("canvas"); shadowCv.width = shadowCv.height = 128;
  (function () { var c = shadowCv.getContext("2d"), g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(0,0,0,.75)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); })();
  var shadow = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCv), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; real.add(shadow);
  // cyan under-glow on the floor
  var underglow = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.6), new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, map: new THREE.CanvasTexture(shadowCv) }));
  underglow.rotation.x = -Math.PI / 2; underglow.position.y = 0.02; real.add(underglow);

  real.position.y = -0.62; // sit on the floor grid
  real.visible = false;

  // ---------- wireframe <-> real sweep ----------
  var planeReal = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -6);  // keeps x <= c
  var planeRobot = new THREE.Plane(new THREE.Vector3(1, 0, 0), 6);   // keeps x >= c
  function clipAll(root, plane) {
    root.traverse(function (o) {
      if (!o.material) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { m.clippingPlanes = [plane]; m.needsUpdate = true; });
    });
  }
  clipAll(real, planeReal); clipAll(car, planeRobot);
  var mode = "robot", blend = 0, manual = false;

  var modes = document.createElement("div");
  modes.className = "hero3d-modes";
  modes.innerHTML = '<button type="button" data-mode="robot" aria-pressed="true">ROBOT</button><button type="button" data-mode="car" aria-pressed="false">REAL CAR</button>';
  host.appendChild(modes);
  function setMode(m, byUser) {
    mode = m; if (byUser) manual = true; host.classList.toggle("mode-car", m === "car");
    Array.prototype.forEach.call(modes.children, function (b) { b.setAttribute("aria-pressed", b.dataset.mode === m ? "true" : "false"); });
  }
  modes.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setMode(b.dataset.mode, true); });
  // paint picker (visible in real-car mode)
  var paintBox = document.createElement("div");
  paintBox.className = "hero3d-paint";
  paintBox.setAttribute("role", "group"); paintBox.setAttribute("aria-label", "Car paint colour");
  var swatches = [["Cyan", 0x14b4d6], ["Violet", 0x7c5cff], ["Crimson", 0xe11d48], ["Lime", 0x84cc16], ["Amber", 0xf59e0b], ["Pearl", 0xe8eef7]];
  swatches.forEach(function (sw, i) {
    var b = document.createElement("button"); b.type = "button"; b.title = sw[0]; b.setAttribute("aria-label", sw[0] + " paint");
    b.style.setProperty("--sw", "#" + ("000000" + sw[1].toString(16)).slice(-6)); b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
    b.addEventListener("click", function () { setPaint(sw[1], i); });
    paintBox.appendChild(b);
  });
  host.appendChild(paintBox);
  function setPaint(hex, idx) {
    paint.color.setHex(hex);
    if (idx == null) idx = swatches.findIndex(function (x) { return x[1] === hex; });
    Array.prototype.forEach.call(paintBox.children, function (b, k) { b.setAttribute("aria-pressed", k === idx ? "true" : "false"); });
  }
  window.TMMV3D = { setMode: function (m) { setMode(m, true); }, setPaint: function (hex) { setPaint(hex); }, swatches: swatches };
  // soft-light rig for the physical materials
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  var key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 7, 3); scene.add(key);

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
    real.rotation.y = car.rotation.y; real.scale.copy(car.scale);

    // auto demo: robot -> real car -> robot, until the visitor picks a mode
    if (!manual && !reduced) { var cyc = clock.elapsedTime % 21.6; var want = (cyc >= 7.6 && cyc < 18.8) ? "car" : "robot"; if (want !== mode) setMode(want, false); }
    var goal = mode === "car" ? 1 : 0;
    blend += Math.sign(goal - blend) * Math.min(Math.abs(goal - blend), dt / 1.4);
    var sw = ease(clamp(blend)) * 12 - 6;
    planeReal.constant = sw; planeRobot.constant = -sw;
    real.visible = blend > 0.001; car.visible = blend < 0.999; beam.visible = beam.visible && car.visible;

    // real car life: spinning wheels, suspension, pulsing lights
    wheels.forEach(function (w) { w.rotation.z -= dt * 3.2; });
    real.position.y = -0.62 + Math.sin(clock.elapsedTime * 2.1) * 0.012;
    var lp = 0.8 + 0.2 * Math.sin(clock.elapsedTime * 3);
    beamsReal.forEach(function (b) { b.material.opacity = 0.03 + 0.025 * lp; });
    drlMat.color.setHex(CYAN).multiplyScalar(0.7 + 0.5 * lp);
    camera.position.y = 5.4 * (1 + tilt);
    camera.lookAt(0, 0.9, 0);

    // particles drift
    var pa = pGeo.attributes.position;
    for (var i = 0; i < N; i++) { pa.array[i * 3 + 1] += Math.sin(clock.elapsedTime + seeds[i]) * 0.002; }
    pa.needsUpdate = true;

    var st = blend > 0.5 ? (blend > 0.98 ? "REAL CAR / RENDERED" : "RENDERING...") : stateAt(T);
    if (st !== lastState) { stateEl.textContent = st; lastState = st; }
    renderer.render(scene, camera);
  }
  frame();
})();
