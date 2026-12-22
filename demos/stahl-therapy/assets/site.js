// Demo passcode gate (soft lock) + mobile menu. Loaded in <head> on every page.
(function () {
  var KEY = "sth_pass";
  var HASH = "1eb4b4d02062660163c1fc27bfb6dbd3e3b47752359bb4e691403cd9addf0fec";
  var GATED = document.documentElement.hasAttribute("data-gate");
  async function sha(s) {
    var b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join("");
  }
  async function ok(p) { return !!p && (await sha(p.trim().toLowerCase())) === HASH; }
  function unlock() {
    document.body.classList.remove("locked");
    var g = document.getElementById("gate");
    if (g) g.remove();
  }
  function menu() {
    var b = document.querySelector(".menu-btn"), n = document.getElementById("nav");
    if (!b || !n) return;
    b.addEventListener("click", function () {
      var open = n.classList.toggle("open");
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  document.addEventListener("DOMContentLoaded", async function () {
    menu();
    if (!GATED) return;
    document.body.classList.add("locked");
    var stored = null;
    try { stored = sessionStorage.getItem(KEY); } catch (e) {}
    if (await ok(stored)) return unlock();
    var g = document.createElement("div");
    g.id = "gate";
    g.innerHTML =
      '<form><h2>Stahl Therapy</h2><p>This site is in private preview. Enter the passcode to continue.</p>' +
      '<label><span>Passcode</span><input type="password" autocomplete="off" required></label>' +
      '<p class="err" aria-live="polite"></p><button class="btn btn-primary" type="submit">Open preview</button></form>';
    document.body.prepend(g);
    var input = g.querySelector("input");
    input.focus();
    g.querySelector("form").addEventListener("submit", async function (e) {
      e.preventDefault();
      if (await ok(input.value)) {
        try { sessionStorage.setItem(KEY, input.value.trim().toLowerCase()); } catch (e2) {}
        unlock();
      } else {
        g.querySelector(".err").textContent = "That passcode didn't match.";
        input.select();
      }
    });
  });
})();

// Hero water: starts choppy, settles once in under 5 seconds, then stops.
// The page already contains the settled drawing, so no JS or reduced motion just shows calm water.
(function () {
  var W = 1600, H = 240, N = 11, STEP = 20, MS = 4800;
  function draw(chop, drift) {
    var d = "";
    for (var i = 0; i < N; i++) {
      var k = i / (N - 1);
      var yc = 24 + (H - 24) * Math.pow(k, 0.92);
      var next = 24 + (H - 24) * Math.pow((i + 1) / (N - 1), 0.92);
      var th = 1.2 + (next - yc + 3) * Math.pow(k, 1.5);
      var amp = Math.pow(1 - k, 1.2) * 10 * chop + 1.6 * (1 - k);
      var top = [], bot = [];
      for (var x = 0; x <= W; x += STEP) {
        var y = yc + amp * (Math.sin(x / 74 + i * 1.3 - drift) * 0.6 + Math.sin(x / 31 - i * 2.1 + drift * 1.7) * 0.4);
        top.push(x + " " + (y - th / 2).toFixed(1));
        bot.unshift(x + " " + (y + th / 2).toFixed(1));
      }
      d += "M" + top.join("L") + "L" + bot.join("L") + "Z";
    }
    return d + "M0 " + (H - 36) + "H" + W + "V" + H + "H0Z";
  }
  document.addEventListener("DOMContentLoaded", function () {
    var svg = document.querySelector("[data-water]");
    if (!svg || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var path = svg.querySelector("path");
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var t0 = null;
      requestAnimationFrame(function step(now) {
        if (t0 === null) t0 = now;
        var left = 1 - Math.min(1, (now - t0) / MS);
        path.setAttribute("d", draw(0.35 + 1.5 * left * left, 7 * left * left));
        if (left > 0) requestAnimationFrame(step);
      });
    });
    io.observe(svg);
  });
})();
