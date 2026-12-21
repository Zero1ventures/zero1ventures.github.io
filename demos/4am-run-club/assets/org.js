// 4AM Run Club demo: organizer page (needs the organizer key on top of the demo passcode).
(function () {
  var API = "https://qnrhpgxndmktegittmii.supabase.co/functions/v1/arc-runs";
  var TZ = "America/New_York";
  var KEY = "arc_org";
  var runs = [];
  var cal = null;
  function focusEl(el) {
    if (!el) return;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  }
  var orgKey = function () { try { return sessionStorage.getItem(KEY) || ""; } catch (e) { return ""; } };
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function call(payload) {
    return fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json", "x-demo-pass": window.ARC.pass(), "x-organizer-key": orgKey() },
      body: JSON.stringify(payload),
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.error || "Request failed"); e.status = r.status; throw e; } return j; }); });
  }
  var fLong = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  var fShort = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  // datetime-local <-> ISO, always in Eastern time
  function toLocalInput(iso) {
    var p = {}; new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso)).forEach(function (x) { p[x.type] = x.value; });
    return p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute;
  }
  function fromLocalInput(v) {
    var guess = new Date(v + ":00Z");
    for (var i = 0; i < 2; i++) { var shown = new Date(toLocalInput(guess.toISOString()) + ":00Z"); guess = new Date(guess.getTime() + (new Date(v + ":00Z") - shown)); }
    return guess.toISOString();
  }

  function render() {
    var up = runs.filter(function (r) { return new Date(r.starts_at) > new Date(Date.now() - 3 * 3600e3); });
    var next = up.find(function (r) { return r.status === "scheduled"; });
    var total = runs.reduce(function (n, r) { return n + r.rsvps.length; }, 0);
    $("#stats").innerHTML =
      '<div class="stat"><b>' + (next ? next.rsvps.length : 0) + '</b><span>coming to the next run' + (next ? " (" + fShort.format(new Date(next.starts_at)) + ")" : "") + "</span></div>" +
      '<div class="stat"><b>' + up.filter(function (r) { return r.status === "scheduled"; }).length + "</b><span>upcoming runs</span></div>" +
      '<div class="stat"><b>' + total + "</b><span>RSVPs on the calendar</span></div>";
    $("#org-runs").innerHTML = runs.map(function (r) {
      var rows = r.rsvps.map(function (x) {
        return "<tr><td>" + esc(x.first_name) + "</td><td>" + esc(x.email) + "</td><td>" + fShort.format(new Date(x.created_at)) +
          '</td><td><button class="linkish" data-act="rm" data-id="' + x.id + '">Remove</button></td></tr>';
      }).join("");
      return '<article class="org-run" data-id="' + r.id + '"><header><div><h3 style="margin:0">' + esc(r.title) +
        (r.status === "cancelled" ? ' <span class="tag-cancel">CANCELLED</span>' : "") + "</h3>" +
        '<div class="muted">' + fLong.format(new Date(r.starts_at)) + " · " + esc(r.meet_spot) + (r.distance ? " · " + esc(r.distance) : "") + "</div></div>" +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="edit">Edit</button>' +
        '<button class="btn btn-ghost" data-act="toggle">' + (r.status === "cancelled" ? "Reinstate" : "Cancel run") + "</button></div></header>" +
        (r.rsvps.length ? '<div class="overflow"><table><thead><tr><th>' + r.rsvps.length + " coming</th><th>Email</th><th>Signed up</th><th></th></tr></thead><tbody>" + rows + "</tbody></table></div>"
          : '<p class="muted" style="margin:10px 0 0">No RSVPs yet.</p>') + "</article>";
    }).join("") || '<p class="muted">No runs yet. Add one above.</p>';
  }

  function load() {
    if (!cal && window.ARCCal) cal = window.ARCCal(document.getElementById("org-cal"), {
      pickEmpty: true,
      badge: function (r) { return r.rsvps.length; },
      onPick: function (k, r) {
        if (r) return focusEl(document.querySelector('.org-run[data-id="' + r.id + '"]'));
        fillForm(null);
        $("#run-form").elements.starts_at.value = k + "T04:00";
        focusEl($("#run-form").closest(".card"));
        $("#run-form").elements.title.focus({ preventScroll: true });
      },
    });
    return call({ action: "org_list" }).then(function (res) { runs = res.runs || []; render(); if (cal) cal.update(runs); });
  }

  function fillForm(r) {
    var f = $("#run-form");
    f.elements.id_.value = r ? r.id : "";
    f.elements.starts_at.value = r ? toLocalInput(r.starts_at) : "";
    f.elements.title.value = r ? r.title : "Weekly fun run";
    f.elements.meet_spot.value = r ? r.meet_spot : "Parking lot in front of Sets Fitness";
    f.elements.address.value = r ? r.address : "19651 Bruce B Downs Blvd, Tampa, FL 33647";
    f.elements.distance.value = r ? r.distance || "" : "";
    f.elements.notes.value = r ? r.notes || "" : "No pace. No pressure. Everyone is welcome.";
    $("#form-title").textContent = r ? "Edit run" : "Add a run";
    $("#form-cancel").hidden = !r;
    if (r) f.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function start() {
    $("#key-box").hidden = true; $("#org-main").hidden = false;
    fillForm(null);
    load();
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var art = b.closest(".org-run"), r = art && runs.find(function (x) { return x.id === Number(art.dataset.id); });
    if (b.dataset.act === "edit") return fillForm(r);
    if (b.dataset.act === "toggle") {
      b.disabled = true;
      return call({ action: "org_save", run: Object.assign({}, r, { status: r.status === "cancelled" ? "scheduled" : "cancelled" }) }).then(load);
    }
    if (b.dataset.act === "rm") {
      if (!confirm("Remove this RSVP?")) return;
      return call({ action: "org_remove_rsvp", rsvp_id: Number(b.dataset.id) }).then(load);
    }
  });

  window.ARC.ready.then(function () {
    $("#key-form").addEventListener("submit", function (e) {
      e.preventDefault();
      try { sessionStorage.setItem(KEY, e.target.elements.key.value.trim()); } catch (x) {}
      call({ action: "org_list" }).then(function () { start(); })
        .catch(function () { $("#key-err").textContent = "That organizer key didn't work."; });
    });
    $("#run-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, btn = f.querySelector("button[type=submit]"); btn.disabled = true;
      call({ action: "org_save", run: {
        id: f.elements.id_.value ? Number(f.elements.id_.value) : undefined, starts_at: fromLocalInput(f.elements.starts_at.value),
        title: f.elements.title.value, meet_spot: f.elements.meet_spot.value, address: f.elements.address.value, distance: f.elements.distance.value, notes: f.elements.notes.value,
        status: f.elements.id_.value ? (runs.find(function (x) { return x.id === Number(f.elements.id_.value); }) || {}).status : "scheduled",
      } }).then(function () { fillForm(null); return load(); })
        .catch(function (err) { alert(err.message); }).finally(function () { btn.disabled = false; });
    });
    $("#form-cancel").addEventListener("click", function () { fillForm(null); });
    if (orgKey()) call({ action: "org_list" }).then(start).catch(function () {});
  });
})();
