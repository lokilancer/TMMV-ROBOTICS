// TMMV Robotics — extra features: command palette (Ctrl/Cmd+K), section dots, back-to-top, toasts
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function go(id) {
    var el = id === "top" ? document.body : document.getElementById(id); if (!el) return;
    window.scrollTo({ top: id === "top" ? 0 : el.getBoundingClientRect().top + window.scrollY - 70, behavior: reduced ? "auto" : "smooth" });
  }

  /* ---- toast ---- */
  var toastEl = document.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); toastEl.setAttribute("aria-live", "polite"); document.body.appendChild(toastEl);
  var toastT;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 2200); }

  /* ---- section dots + back to top ---- */
  var secs = [["home", "Home"], ["about", "About"], ["team", "The team"], ["work", "What we do"], ["activities", "Activities"]];
  var dots = document.createElement("nav"); dots.className = "section-dots"; dots.setAttribute("aria-label", "Page sections");
  secs.forEach(function (s) {
    var a = document.createElement("a"); a.href = "#" + s[0]; a.dataset.id = s[0]; a.setAttribute("aria-label", s[1]);
    a.innerHTML = '<span>' + s[1] + '</span>'; a.addEventListener("click", function (e) { e.preventDefault(); go(s[0]); }); dots.appendChild(a);
  });
  document.body.appendChild(dots);
  var up = document.createElement("button"); up.type = "button"; up.className = "to-top"; up.setAttribute("aria-label", "Back to top"); up.innerHTML = "↑";
  up.addEventListener("click", function () { go("top"); }); document.body.appendChild(up);
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY + window.innerHeight * 0.35, cur = "home";
    secs.forEach(function (s) { var el = document.getElementById(s[0]); if (el && el.offsetTop <= y) cur = s[0]; });
    Array.prototype.forEach.call(dots.children, function (a) { a.classList.toggle("on", a.dataset.id === cur); });
    up.classList.toggle("show", window.scrollY > 700);
    dots.classList.toggle("show", window.scrollY > 200);
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---- command palette ---- */
  var cmds = [];
  function add(group, label, hint, run) { cmds.push({ group: group, label: label, hint: hint || "", run: run }); }
  secs.forEach(function (s) { add("Go to", s[1], "section", function () { go(s[0]); }); });
  add("Appearance", "Toggle light / dark theme", "theme", function () { var b = $("#themeToggle"); if (b) b.click(); });
  add("Hero 3D", "Show the robot", "wireframe", function () { if (window.TMMV3D) { go("home"); window.TMMV3D.setMode("robot"); } });
  add("Hero 3D", "Show the real car", "render", function () { if (window.TMMV3D) { go("home"); window.TMMV3D.setMode("car"); } });
  if (window.TMMV3D && window.TMMV3D.swatches) window.TMMV3D.swatches.forEach(function (sw) {
    add("Car paint", "Paint it " + sw[0].toLowerCase(), "colour", function () { if (window.TMMV3D) { go("home"); window.TMMV3D.setMode("car"); window.TMMV3D.setPaint(sw[1]); } });
  });
  add("Share", "Copy link to this page", "clipboard", function () {
    var url = location.href.split("#")[0];
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast("Link copied"); }, function () { toast("Couldn't copy — select the address bar"); });
  });
  add("Help", "Keyboard shortcuts", "?", function () { toast("Ctrl/⌘ + K  or  /  opens this menu · Esc closes"); });

  var overlay = document.createElement("div"); overlay.className = "cmdk"; overlay.hidden = true;
  overlay.innerHTML = '<div class="cmdk-box" role="dialog" aria-modal="true" aria-label="Command menu"><div class="cmdk-top"><span class="cmdk-icon">⌘</span><input class="cmdk-input" type="text" placeholder="Type a command…  (try “car”, “team”, “paint”)" aria-label="Search commands" autocomplete="off" spellcheck="false"><kbd>esc</kbd></div><ul class="cmdk-list" role="listbox"></ul><div class="cmdk-foot"><span>↑↓ navigate</span><span>↵ run</span><span>esc close</span></div></div>';
  document.body.appendChild(overlay);
  var input = $(".cmdk-input", overlay), list = $(".cmdk-list", overlay), sel = 0, shown = [], lastFocus = null;
  function render() {
    var q = input.value.trim().toLowerCase();
    shown = cmds.filter(function (c) { return !q || (c.group + " " + c.label + " " + c.hint).toLowerCase().indexOf(q) > -1; });
    if (sel >= shown.length) sel = Math.max(0, shown.length - 1);
    list.innerHTML = "";
    if (!shown.length) { list.innerHTML = '<li class="cmdk-empty">No matches</li>'; return; }
    shown.forEach(function (c, i) {
      var li = document.createElement("li"); li.setAttribute("role", "option"); li.setAttribute("aria-selected", i === sel ? "true" : "false");
      li.innerHTML = '<span class="g"></span><span class="l"></span><span class="h"></span>';
      li.children[0].textContent = c.group; li.children[1].textContent = c.label; li.children[2].textContent = c.hint;
      li.addEventListener("mousemove", function () { if (sel !== i) { sel = i; mark(); } });
      li.addEventListener("click", function () { run(c); });
      list.appendChild(li);
    });
  }
  function mark() { Array.prototype.forEach.call(list.children, function (li, i) { li.setAttribute("aria-selected", i === sel ? "true" : "false"); if (i === sel && li.scrollIntoView) li.scrollIntoView({ block: "nearest" }); }); }
  function open() { lastFocus = document.activeElement; overlay.hidden = false; document.body.classList.add("cmdk-open"); input.value = ""; sel = 0; render(); setTimeout(function () { input.focus(); }, 10); }
  function close() { overlay.hidden = true; document.body.classList.remove("cmdk-open"); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }
  function run(c) { close(); setTimeout(function () { c.run(); }, 60); }
  input.addEventListener("input", function () { sel = 0; render(); });
  overlay.addEventListener("mousedown", function (e) { if (e.target === overlay) close(); });
  document.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
    if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); overlay.hidden ? open() : close(); return; }
    if (e.key === "/" && !typing && overlay.hidden) { e.preventDefault(); open(); return; }
    if (overlay.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); mark(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); mark(); }
    else if (e.key === "Enter") { e.preventDefault(); if (shown[sel]) run(shown[sel]); }
    else if (e.key === "Tab") { e.preventDefault(); input.focus(); } // keep focus inside the dialog
  });
  var hintBtn = document.createElement("button"); hintBtn.type = "button"; hintBtn.className = "cmdk-hint"; hintBtn.setAttribute("aria-label", "Open command menu");
  hintBtn.innerHTML = '<span>⌘K</span>'; hintBtn.addEventListener("click", open); document.body.appendChild(hintBtn);
})();
