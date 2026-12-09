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
      '<form><h2>Concept preview</h2><p>This is a private concept demo by Zero1 Ventures. Enter the passcode to continue.</p>' +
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
