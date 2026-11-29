/* Obsidian + Crimson effects: particles, cursor glow, 3D tilt, card spotlight.
   Vanilla JS, independent of the React bundle (it never touches React-owned DOM). */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var isLight = function () { return document.documentElement.getAttribute("data-theme") === "light"; };

  /* ---------- Crimson particles ---------- */
  function initParticles() {
    if (reduce) return;
    var canvas = document.createElement("canvas");
    canvas.id = "obs-particles";
    canvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(canvas, document.body.firstChild);
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, parts = [], mx = 0, my = 0, raf = 0;

    function size() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(24, Math.min(70, Math.round((w * h) / 28000)));
      while (parts.length < count) parts.push(spawn(true));
      parts.length = count;
    }
    function spawn(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + 10,
        r: Math.random() * 1.6 + .4,
        vy: -(Math.random() * .22 + .06),
        vx: (Math.random() - .5) * .12,
        a: Math.random() * .5 + .15,
        p: Math.random() * Math.PI * 2,
        hot: Math.random() < .25
      };
    }
    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      var px = (mx - w / 2) * .004, py = (my - h / 2) * .004;
      for (var i = 0; i < parts.length; i++) {
        var q = parts[i];
        q.x += q.vx + px * q.r; q.y += q.vy + py * q.r * .5;
        if (q.y < -10 || q.x < -10 || q.x > w + 10) { parts[i] = spawn(false); continue; }
        var tw = .6 + .4 * Math.sin(t / 900 + q.p);
        var alpha = q.a * tw;
        var rgb = q.hot ? "251,113,133" : "225,29,72";
        var g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r * 6);
        g.addColorStop(0, "rgba(" + rgb + "," + alpha + ")");
        g.addColorStop(1, "rgba(" + rgb + ",0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 6, 0, 6.2832); ctx.fill();
        ctx.fillStyle = "rgba(" + rgb + "," + Math.min(1, alpha + .25) + ")";
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.2832); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf) raf = requestAnimationFrame(frame); }
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    window.addEventListener("resize", size, { passive: true });
    window.addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
    size(); mx = w / 2; my = h / 2; start();
  }

  /* ---------- Cursor-following red glow ---------- */
  function initCursorGlow() {
    if (reduce || !finePointer) return;
    var el = document.createElement("div");
    el.id = "obs-cursor-glow";
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
    var tx = 0, ty = 0, x = 0, y = 0, running = false;
    function loop() {
      x += (tx - x) * .14; y += (ty - y) * .14;
      el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      if (Math.abs(tx - x) > .3 || Math.abs(ty - y) > .3) requestAnimationFrame(loop); else running = false;
    }
    window.addEventListener("pointermove", function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!el.classList.contains("on") && !isLight()) { x = tx; y = ty; el.classList.add("on"); }
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", function () { el.classList.remove("on"); });
  }

  /* ---------- 3D tilt (project cards) + spotlight (all glass cards) ---------- */
  function initCards() {
    if (!finePointer) return;
    var active = null, pending = null, ticking = false;
    function apply() {
      ticking = false;
      if (!pending) return;
      var e = pending, card = e.target.closest ? e.target.closest(".section-surface") : null;
      if (active && active !== card) reset(active);
      active = card;
      if (!card) return;
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      if (!reduce && card.classList.contains("pcard")) {
        card.style.setProperty("--ry", ((px - .5) * 12).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((.5 - py) * 10).toFixed(2) + "deg");
      }
    }
    function reset(card) {
      card.style.removeProperty("--rx"); card.style.removeProperty("--ry");
    }
    document.addEventListener("pointermove", function (e) {
      pending = e;
      if (!ticking) { ticking = true; requestAnimationFrame(apply); }
    }, { passive: true });
    document.addEventListener("pointerleave", function () { if (active) { reset(active); active = null; } });
  }

  function init() { initParticles(); initCursorGlow(); initCards(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
