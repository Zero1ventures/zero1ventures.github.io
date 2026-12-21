// 4AM Run Club demo: small month calendar shared by the public page and the organizer page.
// ARCCal(el, {onPick(dateKey, run|null), badge(run) -> string|null, mine(run) -> bool, pickEmpty: bool})
(function () {
  var TZ = "America/New_York";
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  var monthFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
  var longFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
  function key(iso) { return keyFmt.format(new Date(iso)); }          // YYYY-MM-DD in Eastern time
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  window.ARCCal = function (el, opts) {
    opts = opts || {};
    var runs = [], byDay = {}, ym = null; // ym = [year, monthIndex]

    function render() {
      if (!ym) { var t = key(new Date().toISOString()).split("-"); ym = [+t[0], +t[1] - 1]; }
      var y = ym[0], m = ym[1];
      var first = new Date(Date.UTC(y, m, 1)), days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      var today = key(new Date().toISOString());
      var h = '<div class="cal-head"><button type="button" class="cal-nav" data-nav="-1" aria-label="Previous month">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        '<div class="cal-title" aria-live="polite">' + monthFmt.format(first) + "</div>" +
        '<button type="button" class="cal-nav" data-nav="1" aria-label="Next month">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>' +
        '<div class="cal-grid" role="grid">' + DOW.map(function (d) { return '<div class="cal-dow" aria-hidden="true">' + d.slice(0, 1) + "</div>"; }).join("");
      for (var i = 0; i < first.getUTCDay(); i++) h += '<div class="cal-day empty" aria-hidden="true"></div>';
      for (var d = 1; d <= days; d++) {
        var k = y + "-" + pad(m + 1) + "-" + pad(d), r = byDay[k], cls = "cal-day";
        var label = longFmt.format(new Date(Date.UTC(y, m, d)));
        if (k === today) cls += " today";
        if (r) {
          var cancelled = r.status === "cancelled", mine = opts.mine && opts.mine(r);
          cls += " has-run" + (cancelled ? " cancelled" : "") + (mine ? " mine" : "");
          var b = opts.badge ? opts.badge(r) : null;
          label += ": " + (cancelled ? "run cancelled" : "run at 4:00 AM") + (mine ? ", you're in" : "") + (b != null ? ", " + b + " going" : "");
          h += '<button type="button" class="' + cls + '" data-key="' + k + '" aria-label="' + label + '"><span>' + d + "</span>" +
            (b != null && !cancelled ? '<span class="cal-badge">' + b + "</span>" : '<span class="cal-dot" aria-hidden="true"></span>') + "</button>";
        } else if (opts.pickEmpty) {
          h += '<button type="button" class="' + cls + ' open" data-key="' + k + '" aria-label="' + label + ': add a run"><span>' + d + "</span></button>";
        } else {
          h += '<div class="' + cls + '"><span>' + d + "</span></div>";
        }
      }
      h += "</div>" + '<div class="cal-legend"><span><i class="lg lg-run"></i>Run</span>' +
        (opts.mine ? '<span><i class="lg lg-mine"></i>You\'re in</span>' : "") + '<span><i class="lg lg-cancel"></i>Cancelled</span></div>';
      el.innerHTML = h;
    }

    el.addEventListener("click", function (e) {
      var n = e.target.closest("[data-nav]");
      if (n) { var mm = ym[1] + Number(n.dataset.nav); ym = [ym[0] + Math.floor(mm / 12), ((mm % 12) + 12) % 12]; return render(); }
      var c = e.target.closest("[data-key]");
      if (c && opts.onPick) opts.onPick(c.dataset.key, byDay[c.dataset.key] || null);
    });

    return {
      update: function (list) {
        runs = list || []; byDay = {};
        runs.forEach(function (r) { var k = key(r.starts_at); if (!byDay[k] || byDay[k].status === "cancelled") byDay[k] = r; });
        if (!ym) {
          var next = runs.find(function (r) { return r.status === "scheduled" && new Date(r.starts_at) > new Date(); }) || runs[0];
          if (next) { var p = key(next.starts_at).split("-"); ym = [+p[0], +p[1] - 1]; }
        }
        render();
      },
      key: key,
    };
  };
})();
