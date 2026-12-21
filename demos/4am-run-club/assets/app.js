// 4AM Run Club demo: run calendar + RSVPs.
(function () {
  var API = "https://qnrhpgxndmktegittmii.supabase.co/functions/v1/arc-runs";
  var TZ = "America/New_York";
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("arc_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("arc_" + k, JSON.stringify(v)); } catch (e) {} },
  };
  var tokens = store.get("tokens", {});   // run_id -> cancel token
  var me = store.get("me", {});           // {first_name, email}
  var runs = [];
  var cal = null;
  function focusRun(sel) {
    var el = document.querySelector(sel); if (!el) return;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  }

  function call(payload) {
    return fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json", "x-demo-pass": window.ARC.pass() },
      body: JSON.stringify(payload),
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "Request failed"); return j; }); });
  }

  var fmt = function (opts) { return new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: TZ }, opts)); };
  var fDow = fmt({ weekday: "short" }), fDay = fmt({ day: "numeric" }), fMon = fmt({ month: "short" }),
      fMonthYear = fmt({ month: "long", year: "numeric" }), fTime = fmt({ hour: "numeric", minute: "2-digit" }),
      fLong = fmt({ weekday: "long", month: "long", day: "numeric" });

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function goingText(r) {
    var n = r.going.length;
    if (!n) return "Be the first to say you're in.";
    var names = r.going.slice(0, 4).map(esc).join(", ");
    return "<b>" + n + (n === 1 ? " runner" : " runners") + " in</b> · " + names + (n > 4 ? " +" + (n - 4) + " more" : "");
  }

  function toast(msg) {
    var t = document.createElement("div");
    t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }

  function ics(r) {
    var s = new Date(r.starts_at), e = new Date(s.getTime() + 75 * 60000);
    var z = function (d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
    var body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//4AM Run Club//EN", "BEGIN:VEVENT",
      "UID:arc-" + r.id + "@4amrunclub", "DTSTAMP:" + z(new Date()), "DTSTART:" + z(s), "DTEND:" + z(e),
      "SUMMARY:4AM Run Club: " + r.title, "LOCATION:" + r.meet_spot + ", " + r.address.replace(/,/g, "\\,"),
      "DESCRIPTION:" + (r.notes || "Miles before sunrise.").replace(/,/g, "\\,"), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
    a.download = "4am-run-club-" + r.starts_at.slice(0, 10) + ".ics";
    a.click();
  }

  function render() {
    var list = document.getElementById("run-list");
    if (!runs.length) { list.innerHTML = '<p class="muted">No runs on the calendar yet. Check back soon.</p>'; return; }
    var html = "", month = "";
    runs.forEach(function (r) {
      var d = new Date(r.starts_at), m = fMonthYear.format(d);
      if (m !== month) { html += '<p class="month">' + m + "</p>"; month = m; }
      var mine = !!tokens[r.id], cancelled = r.status === "cancelled";
      html += '<article class="run' + (mine ? " mine" : "") + (cancelled ? " cancelled" : "") + '" data-id="' + r.id + '">' +
        '<div class="date"><div class="dow">' + fDow.format(d).toUpperCase() + '</div><div class="day">' + fDay.format(d) +
        '</div><div class="mon">' + fMon.format(d).toUpperCase() + "</div></div>" +
        "<div><h3>" + esc(r.title) + "</h3>" +
        '<div class="meta">' + fTime.format(d) + " · " + esc(r.meet_spot) + (r.distance ? " · " + esc(r.distance) : "") + "</div>" +
        (cancelled ? '<div class="tag-cancel">CANCELLED</div>' : '<div class="going">' + goingText(r) + "</div>") + "</div>" +
        '<div class="run-actions">' +
        (cancelled ? "" : mine
          ? '<span class="youre-in">You\'re in</span><button class="btn btn-ghost" data-act="cancel">Can\'t make it</button>'
          : '<button class="btn btn-primary" data-act="join">I\'m in</button>') +
        (cancelled ? "" : '<button class="linkish" data-act="ics">Add to calendar</button>') +
        "</div></article>";
    });
    list.innerHTML = html;
    renderNext();
    if (cal) cal.update(runs);
  }

  function renderNext() {
    var box = document.getElementById("next-run");
    if (!box) return;
    var r = runs.find(function (x) { return x.status === "scheduled" && new Date(x.starts_at) > new Date(); });
    if (!r) { box.hidden = true; return; }
    box.hidden = false;
    var d = new Date(r.starts_at), ms = d - new Date(), days = Math.floor(ms / 86400000), hrs = Math.floor(ms / 3600000) % 24;
    box.querySelector(".when").textContent = fLong.format(d) + " · " + fTime.format(d);
    box.querySelector(".where").textContent = r.meet_spot;
    box.querySelector(".count").textContent = (days > 0 ? days + (days === 1 ? " day " : " days ") : "") + hrs + (hrs === 1 ? " hour" : " hours") +
      " to go · " + r.going.length + (r.going.length === 1 ? " runner in" : " runners in");
  }

  function openForm(article, r) {
    if (article.querySelector(".rsvp-form")) return;
    var f = document.createElement("form");
    f.className = "rsvp-form";
    f.innerHTML =
      '<label>First name<input name="first_name" maxlength="40" autocomplete="given-name" required></label>' +
      '<label>Email<input name="email" type="email" maxlength="200" autocomplete="email" required></label>' +
      '<button class="btn btn-primary" type="submit">Count me in</button>' +
      '<p class="note">Only your first name shows on the calendar. Your email stays with the organizers and stops duplicate sign-ups.</p>' +
      '<p class="err" aria-live="polite"></p>';
    f.first_name.value = me.first_name || ""; f.email.value = me.email || "";
    article.appendChild(f);
    (me.first_name ? f.querySelector("button") : f.first_name).focus();
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = f.querySelector("button"); btn.disabled = true;
      var data = { first_name: f.first_name.value.trim(), email: f.email.value.trim() };
      call({ action: "rsvp", run_id: r.id, first_name: data.first_name, email: data.email }).then(function (res) {
        me = data; store.set("me", me);
        if (res.token) { tokens[r.id] = res.token; store.set("tokens", tokens); toast("You're in. See you at 4:00 AM."); }
        else toast("You were already on the list for this run.");
        return load();
      }).catch(function (err) { f.querySelector(".err").textContent = err.message; btn.disabled = false; });
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var art = b.closest(".run"), id = Number(art.dataset.id), r = runs.find(function (x) { return x.id === id; });
    var act = b.dataset.act;
    if (act === "ics") return ics(r);
    if (act === "join") return openForm(art, r);
    if (act === "cancel") {
      b.disabled = true;
      call({ action: "cancel", run_id: id, token: tokens[id] }).then(function () {
        delete tokens[id]; store.set("tokens", tokens); toast("Got it. You're off the list for this one."); return load();
      }).catch(function (err) { toast(err.message); b.disabled = false; });
    }
  });

  function load() {
    if (!cal && window.ARCCal) cal = window.ARCCal(document.getElementById("run-cal"), {
      mine: function (r) { return !!tokens[r.id]; },
      onPick: function (k, r) { if (r) focusRun('.run[data-id="' + r.id + '"]'); },
    });
    return call({ action: "list" }).then(function (res) { runs = res.runs || []; render(); })
      .catch(function () { document.getElementById("run-list").innerHTML = '<p class="muted">Couldn\'t load the schedule. Refresh to try again.</p>'; });
  }

  window.ARC.ready.then(load);
})();
