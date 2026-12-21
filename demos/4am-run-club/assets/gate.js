// Demo passcode gate (soft lock; real checks happen server-side via x-demo-pass).
(function () {
  var KEY = "arc_pass";
  var HASH = "0a903fad9e0ceba3da9c705407d7a524f1049d53ae21f12f941d2b2f4fc4fcb2";
  async function sha(s) {
    var b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join("");
  }
  async function ok(p) { return !!p && (await sha(p.trim().toLowerCase())) === HASH; }
  window.ARC = window.ARC || {};
  window.ARC.pass = function () { try { return sessionStorage.getItem(KEY) || ""; } catch (e) { return ""; } };
  window.ARC.ready = new Promise(function (resolve) {
    document.addEventListener("DOMContentLoaded", async function () {
      document.body.classList.add("locked");
      if (await ok(window.ARC.pass())) { document.body.classList.remove("locked"); return resolve(); }
      var g = document.createElement("div");
      g.id = "gate";
      g.innerHTML =
        '<form><h2>Concept preview</h2><p>A private concept demo prepared by Zero1 Ventures for 4AM Run Club. Enter the passcode to continue.</p>' +
        '<label><span>Passcode</span><input type="password" autocomplete="off" required></label>' +
        '<p class="err" aria-live="polite"></p><button class="btn btn-primary" type="submit">Open preview</button></form>';
      document.body.prepend(g);
      var input = g.querySelector("input");
      input.focus();
      g.querySelector("form").addEventListener("submit", async function (e) {
        e.preventDefault();
        if (await ok(input.value)) {
          try { sessionStorage.setItem(KEY, input.value.trim().toLowerCase()); } catch (e2) {}
          g.remove();
          document.body.classList.remove("locked");
          resolve();
        } else {
          g.querySelector(".err").textContent = "That passcode didn't match.";
          input.select();
        }
      });
    });
  });
})();
