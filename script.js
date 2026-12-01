// Twist & Turn — site behaviour: PWA, theme, nav, sheets, rules tabs, hero cube.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- PWA ----------
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    const script = $$("script").find((s) => s.src && s.src.endsWith("/script.js"));
    const url = script ? new URL("service-worker.js", script.src) : new URL("service-worker.js", document.baseURI);
    navigator.serviceWorker.register(url).catch(() => {});
  });
}
let installEvt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); installEvt = e;
  if (sessionStorage.getItem("pwaDismissed")) return;
  const box = document.createElement("div");
  box.className = "pwa"; box.id = "pwa-install-btn";
  box.innerHTML = '<span>Install the app</span><button class="go" type="button">Install</button><button class="x" type="button" aria-label="Dismiss">✕</button>';
  $(".go", box).onclick = async () => { box.remove(); if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; };
  $(".x", box).onclick = () => { box.remove(); sessionStorage.setItem("pwaDismissed", "1"); };
  document.body.appendChild(box);
});
window.addEventListener("appinstalled", () => $("#pwa-install-btn")?.remove());

// ---------- Theme ----------
(() => {
  const root = document.documentElement;
  const apply = (t) => {
    root.dataset.theme = t;
    try { localStorage.setItem("tt-theme", t); } catch (e) {}
    $('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#0A1424" : "#EEF2F8");
  };
  if (!root.dataset.theme) apply(matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-theme-toggle]")) apply(root.dataset.theme === "dark" ? "light" : "dark");
  });
})();

// ---------- Nav ----------
(() => {
  const mb = $("#menuBtn"), nl = $("#navLinks");
  if (mb && nl) {
    const modern = nl.classList.contains("links");
    const setOpen = (o) => {
      if (modern) { nl.classList.toggle("open", o); mb.setAttribute("aria-expanded", o); document.body.classList.toggle("noscroll", o); }
      else { nl.classList.toggle("hidden", !o); mb.innerHTML = o ? "✖" : "☰"; }
    };
    mb.addEventListener("click", () => setOpen(modern ? !nl.classList.contains("open") : nl.classList.contains("hidden")));
    nl.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  }
  const closeMenus = () => $$("[data-menu].open").forEach((m) => { m.classList.remove("open"); $(".menu-trigger", m)?.setAttribute("aria-expanded", "false"); });
  document.addEventListener("click", (e) => {
    const t = e.target.closest(".menu-trigger");
    const m = t?.closest("[data-menu]");
    closeMenus();
    if (m) { m.classList.add("open"); t.setAttribute("aria-expanded", "true"); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenus(); });
  const hdr = $(".hdr") || $("header") || $("nav");
  if (hdr) addEventListener("scroll", () => hdr.classList.toggle("scrolled", scrollY > 12), { passive: true });
})();

// ---------- Side sheets (secondary pages open from the menu) ----------
(() => {
  const sheets = $$("dialog.sheet");
  if (!sheets.length) return;
  const open = (id) => {
    const d = document.getElementById(id);
    if (!d || !d.matches("dialog.sheet") || d.open) return;
    sheets.forEach((s) => s.open && s.close());
    d.showModal(); history.replaceState(null, "", "#" + id);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-sheet]");
    if (a) { e.preventDefault(); open(a.dataset.sheet); return; }
    const c = e.target.closest("[data-close]");
    if (c) { c.closest("dialog").close(); return; }
    if (e.target.matches("dialog.sheet") && e.clientX < e.target.getBoundingClientRect().left + 1) e.target.close();
  });
  sheets.forEach((s) => s.addEventListener("close", () => { if (location.hash === "#" + s.id) history.replaceState(null, "", location.pathname + location.search); }));
  const fromHash = () => location.hash && open(location.hash.slice(1));
  addEventListener("hashchange", fromHash); fromHash();
})();

// ---------- Rules tabs ----------
$$('[role="tablist"]').forEach((tl) => {
  const tabs = $$('[role="tab"]', tl);
  const show = (t, focus) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t));
    t.addEventListener("keydown", (e) => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); show(tabs[(i + k + tabs.length) % tabs.length], true); }
    });
  });
});

// ---------- Hero cube: a real 3x3 that scrambles and solves itself ----------
(() => {
  const stage = $("#stage"), cubeEl = $("#cube");
  if (!stage || !cubeEl) return;
  const COL = ["#1FA463", "#2F6FE0", "#E4422C", "#FF7A1A", "#F4F6FA", "#F6C100"]; // front back right left top bottom
  let S = 56, rx = -26, ry = -38;
  const I = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  const mul = (a, b) => { const r = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k*4+i] * b[c*4+k]; r[c*4+i] = s; } return r; };
  const tr = (x, y, z) => { const m = I(); m[12] = x; m[13] = y; m[14] = z; return m; };
  const rot = (ax, deg) => {
    const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), m = I();
    if (ax === 0) { m[5] = c; m[6] = s; m[9] = -s; m[10] = c; }
    if (ax === 1) { m[0] = c; m[2] = -s; m[8] = s; m[10] = c; }
    if (ax === 2) { m[0] = c; m[1] = s; m[4] = -s; m[5] = c; }
    return m;
  };
  const cubies = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const el = document.createElement("div"); el.className = "cubie";
    const want = [z === 1, z === -1, x === 1, x === -1, y === -1, y === 1];
    want.forEach((w, f) => { const d = document.createElement("div"); d.className = "f f" + f + (w ? " c" : ""); if (w) d.style.backgroundColor = COL[f]; el.appendChild(d); });
    cubeEl.appendChild(el); cubies.push({ el, p: [x, y, z], R: I() });
  }
  const place = (c, turn) => {
    let m = mul(tr(c.p[0] * S, c.p[1] * S, c.p[2] * S), c.R);
    if (turn) m = mul(turn, m);
    c.el.style.transform = "matrix3d(" + m.join(",") + ")";
  };
  const render = () => cubies.forEach((c) => place(c));
  const orient = () => { cubeEl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };
  const fit = () => { S = Math.round(Math.min(64, stage.clientWidth / 6.2)); cubeEl.style.setProperty("--s", S + "px"); render(); };
  fit(); orient(); addEventListener("resize", fit);

  stage.addEventListener("pointerdown", (e) => { stage._d = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", (e) => {
    const d = stage._d; if (!d) return;
    ry += (e.clientX - d[0]) * 0.6; rx = Math.max(-80, Math.min(80, rx - (e.clientY - d[1]) * 0.6));
    stage._d = [e.clientX, e.clientY]; orient();
  });
  ["pointerup", "pointercancel"].forEach((n) => stage.addEventListener(n, () => { stage._d = null; }));

  const scr = $("#scr"), phase = $("#phase"), tm = $("#tm");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { phase.textContent = "Drag to turn the cube"; tm.textContent = ""; return; }

  const MV = { R: [0, 1, 1], L: [0, -1, -1], U: [1, -1, -1], D: [1, 1, 1], F: [2, 1, 1], B: [2, -1, -1] }; // axis, layer, direction
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const turn = (mv, ms) => {
    const [ax, v, sg] = MV[mv[0]], q = mv[1] === "'" ? -1 : mv[1] === "2" ? 2 : 1, ang = sg * q * 90;
    const set = cubies.filter((c) => c.p[ax] === v);
    return new Promise((res) => {
      const t0 = performance.now();
      (function step(now) {
        const k = Math.min(1, (now - t0) / ms);
        const m = rot(ax, ang * ease(k)); set.forEach((c) => place(c, m));
        if (k < 1) return requestAnimationFrame(step);
        const Q = rot(ax, ang);
        set.forEach((c) => { const p = mul(Q, tr(...c.p)); c.p = [Math.round(p[12]), Math.round(p[13]), Math.round(p[14])]; c.R = mul(Q, c.R).map(Math.round); place(c); });
        res();
      })(t0);
    });
  };
  const scramble = () => { const out = []; let last = ""; while (out.length < 12) { const f = "RLUDFB"[Math.random() * 6 | 0]; if (f === last) continue; last = f; out.push(f + ["", "'", "2"][Math.random() * 3 | 0]); } return out; };
  const inv = (s) => s.slice().reverse().map((m) => (m[1] === "'" ? m[0] : m[1] === "2" ? m : m[0] + "'"));
  const show = (seq, label) => { phase.textContent = label; scr.innerHTML = seq.map((m) => `<span>${m}</span>`).join(""); };
  const mark = (i) => [...scr.children].forEach((s, j) => s.classList.toggle("on", j <= i));
  let vis = true; new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(stage);
  const ready = async () => { while (!vis || document.hidden) await sleep(300); };

  (async function loop() {
    await sleep(900);
    for (;;) {
      const sc = scramble(); show(sc, "Scramble"); tm.textContent = "0.00";
      for (let i = 0; i < sc.length; i++) { await ready(); mark(i); await turn(sc[i], 150); }
      await sleep(700);
      const sol = inv(sc); show(sol, "Solve"); await ready();
      const t0 = performance.now(); let run = true;
      (function tick() { if (run) { tm.textContent = ((performance.now() - t0) / 1000).toFixed(2); requestAnimationFrame(tick); } })();
      for (let i = 0; i < sol.length; i++) { await ready(); mark(i); await turn(sol[i], i % 3 ? 170 : 230); }
      run = false; tm.textContent = ((performance.now() - t0) / 1000).toFixed(2);
      await sleep(2800);
    }
  })();
})();

// ---------- Helpers other pages may use ----------
window.scrollToSection = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
window.goToPage = (page) => { window.location.href = page; };
// Escape text coming from Firestore before putting it in innerHTML
window.escapeHtml = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
