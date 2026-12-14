/*!
 * Zorah chat widget v2 — Zero One Response Automation Hub (Zero1 Ventures)
 * v2 = v1's behavior and embed attributes with a modern look: light header, typing dots, pill composer,
 * tinted chips, open/close motion, optional dark theme, and a bottom sheet on phones.
 * New attributes: data-theme="light|dark|auto" (default light), data-header="light|solid" (default light),
 *                 data-placeholder="Ask anything". data-subtitle defaults to "Replies instantly".
 *
 * Embed:
 *   <script src="https://www.zero1co.com/zorah/widget.v2.js" defer
 *           data-key="zpw_..."                      (required, public widget key)
 *           data-title="HeyCrew Help"               (optional)
 *           data-subtitle="Answers from our help articles"   (optional; omit for a title-only header)
 *           data-greeting="Hi! Ask me anything about HeyCrew."
 *           data-color="#16384A"                    (header color)
 *           data-accent="#0ABFBC"                   (visitor messages and buttons; defaults to data-color)
 *           data-launcher-color="#FFD93D"           (launcher; defaults to data-accent)
 *           data-ink="#16384A"                      (dark text on light colors)
 *           data-canvas="#EEF2F1"                   (chat background)
 *           data-font="'Plus Jakarta Sans'"         (body font; must already be loaded by the page)
 *           data-heading-font="'Bricolage Grotesque'"
 *           data-label="Ask HeyCrew"                (launcher text; omit for icon-only)
 *           data-teaser="Questions? I can help."    (one-time prompt above the launcher)
 *           data-teaser-delay="5"                   (seconds)
 *           data-perch="https://.../owner-cutout.png" (optional: person or mascot sitting on top of the launcher; transparent PNG/WebP)
 *           data-perch-bubble="Neil here!"           (optional speech bubble beside the perched image)
 *           data-launcher-avatar="https://.../badge.webp" (optional round photo badge inside the launcher, in place of the chat icon)
 *           data-teaser-intro="Neil here!"           (optional first teaser line, shown for data-teaser-intro-seconds, then the teaser text)
 *           data-teaser-intro-seconds="4"
 *           data-hide-while="#askbox"                (optional: on small screens, hide the launcher while this page element is on screen)
 *           data-suggestions="Q1|Q2|Q3"             (up to 4 starter questions)
 *           data-avatar="https://.../icon.png"      (header icon)
 *           data-badge="AI"                         (small label after the title)
 *           data-feedback="off"                     (hide thumbs up/down; on by default)
 *           data-position="right"                   (right | left)
 *           data-mobile-offset="64"                 (px to lift the launcher above a fixed bottom bar on small screens)
 *           data-mobile-width="880"                 (max viewport width for data-mobile-offset; default 880)
 *           data-support-email="support@example.com"
 *           data-consent="Custom consent text"
 *           data-privacy-url="https://example.com/privacy"></script>
 *
 * JS API: window.Zorah.open(), window.Zorah.open("question") opens the chat and sends that question
 *         (after the visitor accepts the consent notice, if they haven't yet), window.Zorah.close()
 */
(function () {
  "use strict";
  if (window.Zorah && window.Zorah._loaded) return;

  var script = document.currentScript || (function () {
    var s = document.querySelectorAll("script[src*='zorah/widget']");
    return s[s.length - 1];
  })();
  var ds = (script && script.dataset) || {};
  var KEY = (ds.key || "").trim();
  if (!KEY) { console.warn("[Zorah] missing data-key"); return; }

  var hex = function (v, d) { return /^#[0-9a-f]{3,8}$/i.test(v || "") ? v : d; };
  var font = function (v) { return (v || "").replace(/[^\w\s,'"-]/g, "").trim(); };
  var CFG = {
    endpoint: ds.endpoint || "https://qnrhpgxndmktegittmii.supabase.co/functions/v1/ask?forceFunctionRegion=us-west-2",
    title: ds.title || "Help",
    subtitle: ds.subtitle || "",                     // optional second header line
    greeting: ds.greeting || "Hi! How can I help?",
    color: hex(ds.color, "#2563eb"),                 // header
    position: ds.position === "left" ? "left" : "right",
    // Lift the launcher above a site's fixed bottom bar on small screens: data-mobile-offset="64" (px), below data-mobile-width (default 880).
    mobileOffset: Math.max(0, Math.min(200, parseInt(ds.mobileOffset, 10) || 0)),
    mobileWidth: Math.max(320, Math.min(1400, parseInt(ds.mobileWidth, 10) || 880)),
    supportEmail: ds.supportEmail || "",
    privacyUrl: ds.privacyUrl || "",
    consent: ds.consent || "Hi, I'm an AI assistant, so I can make mistakes. Chats are saved and may be reviewed to improve answers. Please don't share passwords or payment details.",
    label: (ds.label || "").slice(0, 40),            // launcher text; empty = icon only
    teaser: (ds.teaser || "").slice(0, 120),         // one-time prompt above the launcher
    teaserDelay: Math.max(0, Math.min(60, Number(ds.teaserDelay) || 5)) * 1000,
    suggestions: (ds.suggestions || "").split("|").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4),
    fontBody: font(ds.font),
    fontHead: font(ds.headingFont),
    avatar: /^https:\/\/[^\s"'<>]+$/i.test(ds.avatar || "") ? ds.avatar : "",   // header icon (https URL)
    perch: /^https:\/\/[^\s"'<>]+$/i.test(ds.perch || "") ? ds.perch : "",       // image sitting on the launcher (https URL)
    perchBubble: (ds.perchBubble || "").slice(0, 30),                             // speech bubble beside it
    launcherAvatar: /^https:\/\/[^\s"'<>]+$/i.test(ds.launcherAvatar || "") ? ds.launcherAvatar : "",  // round badge inside the launcher
    teaserIntro: (ds.teaserIntro || "").slice(0, 40),                             // first teaser line
    teaserIntroMs: Math.max(1, Math.min(20, Number(ds.teaserIntroSeconds) || 4)) * 1000,
    hideWhile: (ds.hideWhile || "").slice(0, 80),                                 // CSS selector of an in-page ask box
    badge: (ds.badge || "").slice(0, 20),                                         // small label after the title, e.g. "AI"
    feedback: ds.feedback !== "off",                                              // thumbs up/down under answers
    theme: ["dark", "auto"].indexOf(ds.theme) >= 0 ? ds.theme : "light",          // light (default) | dark | auto
    header: ds.header === "solid" ? "solid" : "light",                            // light (default) | solid (brand-color bar, v1 look)
    placeholder: (ds.placeholder || "Ask anything").slice(0, 60)
  };
  CFG.feedbackEndpoint = ds.feedbackEndpoint || CFG.endpoint.replace(/\/ask(\?|$)/, "/feedback$1");
  CFG.confirmEndpoint = ds.confirmEndpoint || CFG.endpoint.replace(/\/ask(\?|$)/, "/confirm$1");
  CFG.accent = hex(ds.accent, CFG.color);            // visitor messages and buttons
  CFG.launcher = hex(ds.launcherColor, CFG.accent);  // launcher button
  CFG.canvasSet = !!hex(ds.canvas, "");             // chat background; theme surface unless set
  CFG.canvas = hex(ds.canvas, "");
  CFG.ink = hex(ds.ink, "#111827");                  // dark text on light colors

  var NS = "zorah_" + KEY.slice(-8);
  var store = {
    get: function (k) { try { return sessionStorage.getItem(NS + "_" + k); } catch (e) { return null; } },
    set: function (k, v) { try { v == null ? sessionStorage.removeItem(NS + "_" + k) : sessionStorage.setItem(NS + "_" + k, v); } catch (e) {} }
  };

  // Pick white or the brand's dark text color, whichever has more contrast on the background (WCAG luminance).
  function lum(hx) {
    var h = hx.replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    return [0, 2, 4].map(function (i) {
      var c = parseInt(h.substr(i, 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }).reduce(function (t, c, i) { return t + c * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function onAccent(bg) { return contrast(bg, "#ffffff") >= contrast(bg, CFG.ink) ? "#ffffff" : CFG.ink; }

  var side = CFG.position;
  var BODY = (CFG.fontBody ? CFG.fontBody + "," : "") + "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  var HEAD = CFG.fontHead ? CFG.fontHead + "," + BODY : BODY;
  var PH = 84;   // perched image height (px)
  var css = [
    // Theme surfaces. Light by default; data-theme="dark" or "auto" (follows the visitor's system setting).
    ":host{all:initial;--surface:#fff;--soft:#f1f3f5;--text:#1f2937;--muted:#6b7280;--line:rgba(17,24,39,.09);--tint:var(--soft);--tintline:var(--line);--shadow:0 24px 60px -12px rgba(17,24,39,.30),0 0 0 1px rgba(17,24,39,.06)}",
    ":host([data-theme=dark]){--surface:#17191e;--soft:#25282f;--text:#e8eaed;--muted:#9aa0a6;--line:rgba(255,255,255,.1);--shadow:0 24px 60px -12px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.08)}",
    "@supports (color:color-mix(in srgb,red,blue)){:host{--tint:color-mix(in srgb,var(--accent) 12%,var(--surface));--tintline:color-mix(in srgb,var(--accent) 32%,transparent)}}",
    "[hidden]{display:none!important}",
    "*{box-sizing:border-box;font-family:" + BODY + "}",
    // Launcher
    ".launch{position:fixed;bottom:20px;" + side + ":20px;height:56px;min-width:56px;padding:0 18px;border-radius:28px;border:0;cursor:pointer;background:var(--launch);color:var(--on-launch);box-shadow:0 10px 28px -6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;gap:8px;z-index:2147483000;font:700 15px/1 " + HEAD + ";transition:transform .2s,box-shadow .2s}",
    ".launch:hover{transform:translateY(-2px);box-shadow:0 14px 32px -6px rgba(0,0,0,.4)}",
    ".launch.icon{width:56px;padding:0}",
    ".launch .i2{display:none}.launch.on .i1{display:none}.launch.on .i2{display:flex}",
    ".launch .i1{display:flex}@media (prefers-reduced-motion:no-preference){.launch.on .i2 svg{animation:zspin .25s ease}}",
    "@keyframes zspin{from{transform:rotate(-90deg);opacity:0}to{transform:none;opacity:1}}",
    "@media (prefers-reduced-motion:no-preference){.launch.nudge{animation:zbounce 1.2s ease 2}}",
    "@keyframes zbounce{0%,100%{transform:translateY(0)}30%{transform:translateY(-8px)}60%{transform:translateY(0)}}",
    ".launch:focus-visible,button:focus-visible{outline:3px solid var(--launch);outline-offset:2px}",
    // Perched image and avatar badge (same as v1)
    ".perch{position:absolute;bottom:100%;" + side + ":22px;display:block;line-height:0}",
    ".perch img{height:" + PH + "px;width:auto;display:block;filter:drop-shadow(0 2px 3px rgba(0,0,0,.18))}",
    ".launch.icon .perch{" + side + ":-6px}",
    ".pb{position:absolute;top:10px;" + side + ":100%;margin-" + side + ":4px;white-space:nowrap;background:#fff;color:" + CFG.ink + ";font:700 13px/1 " + HEAD + ";padding:8px 11px;border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.18)}",
    ".pb:after{content:'';position:absolute;top:50%;" + side + ":-5px;width:10px;height:10px;background:#fff;transform:translateY(-50%) rotate(45deg)}",
    "@media (prefers-reduced-motion:no-preference){.pb{animation:zpop .35s ease 1.2s both}}",
    "@keyframes zpop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}",
    ".launch.av{padding-" + (side === "right" ? "left" : "right") + ":74px}",
    ".bdg{position:absolute;" + (side === "right" ? "left" : "right") + ":-14px;bottom:-6px;width:80px;height:auto;filter:drop-shadow(0 4px 8px rgba(0,0,0,.25));pointer-events:none}",
    ".teaser.clock{white-space:nowrap;max-width:none}.teaser.clock:after{left:var(--tail,14px);right:auto}",
    ":host([data-away]) .launch,:host([data-away]) .teaser{display:none!important}",
    // Teaser
    ".teaser{position:fixed;bottom:88px;" + side + ":20px;max-width:260px;background:var(--surface);color:var(--text);border-radius:16px;padding:12px 34px 12px 14px;box-shadow:0 12px 32px -8px rgba(0,0,0,.25),0 0 0 1px var(--line);font-size:14px;line-height:1.4;cursor:pointer;z-index:2147483000}",
    "@media (prefers-reduced-motion:no-preference){.teaser{animation:zup .3s ease both}}",
    ".teaser:after{content:'';position:absolute;bottom:-6px;" + side + ":26px;width:12px;height:12px;background:var(--surface);transform:rotate(45deg)}",
    ".teaser .tx{position:absolute;top:4px;right:4px;background:transparent;border:0;color:var(--muted);font-size:18px;line-height:1;padding:4px 6px;cursor:pointer;border-radius:8px}",
    // Panel
    ".panel{position:fixed;bottom:88px;" + side + ":20px;width:392px;max-width:calc(100vw - 24px);height:600px;max-height:calc(100vh - 110px);background:var(--surface);color:var(--text);border-radius:20px;box-shadow:var(--shadow);display:none;flex-direction:column;overflow:hidden;z-index:2147483001;font-size:14.5px;line-height:1.5;transform-origin:bottom " + side + "}",
    ".panel.open{display:flex}",
    "@media (prefers-reduced-motion:no-preference){.panel.open{animation:zin .24s cubic-bezier(.2,.9,.3,1.15)}.panel.closing{animation:zout .16s ease forwards}.m,.sugg,.card,.typing{animation:zup .22s ease both}}",
    "@keyframes zin{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}",
    "@keyframes zout{to{opacity:0;transform:translateY(10px) scale(.97)}}",
    "@keyframes zup{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
    ".grab{display:none;width:38px;height:5px;border-radius:3px;background:var(--muted);opacity:.35;margin:8px auto 0;flex:none}",
    "@media (max-width:480px){.launch.hide,.teaser.hide{display:none}.launch{bottom:16px;" + side + ":16px}.teaser{bottom:82px;" + side + ":16px}}",
    CFG.mobileOffset ? "@media (max-width:" + CFG.mobileWidth + "px){.launch{bottom:" + (16 + CFG.mobileOffset) + "px}.teaser{bottom:" + (82 + CFG.mobileOffset) + "px}.panel{bottom:" + (88 + CFG.mobileOffset) + "px;max-height:calc(100vh - " + (110 + CFG.mobileOffset) + "px)}}" : "",
    // Phones: a bottom sheet with a grab handle (drag down to close); JS keeps it above the on-screen keyboard.
    "@media (max-width:480px){.panel{left:0;right:0;bottom:0;width:100%;max-width:none;height:calc(100vh - 12px);height:calc(100dvh - 12px);max-height:none;border-radius:20px 20px 0 0;transform-origin:bottom center}.grab{display:block}.head{padding-top:6px}textarea{font-size:16px!important}}",
    "@media (max-width:480px) and (prefers-reduced-motion:no-preference){.panel.open{animation:zsheet .3s cubic-bezier(.2,.9,.3,1)}.panel.closing{animation:zsheetout .2s ease forwards}}",
    "@keyframes zsheet{from{transform:translateY(100%)}to{transform:none}}",
    "@keyframes zsheetout{to{transform:translateY(100%)}}",
    CFG.perch ? ".teaser{bottom:" + (88 + PH) + "px}.launch.teasing .pb{display:none}@media (max-width:480px){.perch img{height:60px}.teaser{display:none!important}.launch.teasing .pb{display:block}}" : "",
    CFG.perch && CFG.mobileOffset ? "@media (max-width:" + CFG.mobileWidth + "px){.teaser{bottom:" + (82 + PH + CFG.mobileOffset) + "px}}" : "",
    // Header: light by default; data-header="solid" keeps the v1-style brand-color bar.
    ".head{background:var(--surface);color:var(--text);padding:12px 10px 12px 16px;display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid var(--line);flex:none}",
    ".head.solid{background:var(--brand);color:var(--on-brand);border-bottom:0}",
    ".head .who{display:flex;align-items:center;gap:11px;min-width:0}",
    ".head b{display:flex;align-items:center;font:700 15.5px/1.2 " + HEAD + "}",
    ".head .sub{display:block;margin-top:2px;font-size:12.5px;color:var(--muted)}.head.solid .sub{color:inherit;opacity:.85}",
    ".ava{position:relative;flex:none;width:38px;height:38px}",
    ".ava img,.ava .ph{width:38px;height:38px;border-radius:50%;object-fit:cover;display:flex;align-items:center;justify-content:center}",
    ".ava img{background:#fff;object-fit:contain;padding:4px;box-shadow:inset 0 0 0 1px var(--line)}.ava .ph{background:var(--brand);color:var(--on-brand)}.head.solid .ava .ph{background:rgba(255,255,255,.18);color:inherit}",
    ".ava .on{position:absolute;right:-1px;bottom:-1px;width:12px;height:12px;border-radius:50%;background:#22c55e;border:2px solid var(--surface)}.head.solid .ava .on{border-color:var(--brand)}",
    ".head .badge{display:inline-block;margin-left:7px;padding:2px 7px;border-radius:999px;font:700 10px/1.4 " + BODY + ";letter-spacing:.05em;text-transform:uppercase;background:var(--tint);color:var(--text)}",
    ".head.solid .badge{background:rgba(255,255,255,.2);color:inherit}",
    ".acts{display:flex;align-items:center;gap:2px}",
    ".ib{background:transparent;border:0;color:var(--muted);cursor:pointer;width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;transition:background .15s,color .15s}",
    ".ib:hover{background:var(--soft);color:var(--text)}.head.solid .ib{color:inherit;opacity:.9}.head.solid .ib:hover{background:rgba(255,255,255,.15)}",
    // Conversation
    ".log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px 14px 10px;display:flex;flex-direction:column;gap:8px;background:var(--canvas,var(--surface))}",
    ".m{max-width:85%;padding:9px 14px;border-radius:18px;word-wrap:break-word}",
    ".m.u{align-self:flex-end;background:var(--accent);color:var(--on-accent);white-space:pre-wrap;border-bottom-right-radius:6px}",
    ".m.b{align-self:flex-start;background:var(--soft);color:var(--text);border-bottom-left-radius:6px}",
    ".m.u+.m.u{border-top-right-radius:6px}.m.b+.m.b{border-top-left-radius:6px}",
    ".m.e{align-self:flex-start;background:#fef2f2;border:1px solid #fecaca;color:#991b1b}",
    ":host([data-theme=dark]) .m.e{background:#3b1d1d;border-color:#5c2828;color:#fecaca}",
    ".m p{margin:0 0 8px}.m p:last-child{margin:0}.m ul,.m ol{margin:4px 0 8px;padding-left:20px}.m li{margin:2px 0}",
    ".m code{background:var(--line);padding:1px 5px;border-radius:5px;font-size:13px}",
    ".m a{color:inherit;text-decoration:underline;text-underline-offset:2px}",
    ".cite{font-size:10.5px;vertical-align:super;opacity:.7}",
    ".gen{margin-top:8px;padding:8px 11px;background:var(--surface);border-radius:12px;font-size:13.5px}",
    ".src{margin-top:8px;padding-top:7px;border-top:1px solid var(--line);font-size:12px;color:var(--muted)}",
    ".fb{display:flex;align-items:center;gap:2px;margin-top:6px;font-size:12px;color:var(--muted)}.fb span{margin-right:4px}",
    ".fb button{background:transparent;border:0;border-radius:8px;padding:4px 6px;cursor:pointer;color:var(--muted);display:flex;align-items:center}",
    ".fb button:hover{background:var(--surface);color:var(--text)}",
    ".fb a{color:var(--text);font-weight:600}",
    // Typing indicator: bouncing dots, plus the server's status text during actions ("Checking availability…").
    ".typing{align-self:flex-start;display:flex;align-items:center;gap:8px;background:var(--soft);border-radius:18px;border-bottom-left-radius:6px;padding:12px 14px;color:var(--muted);font-size:13px}",
    ".dots{display:flex;gap:4px}.dots i{width:7px;height:7px;border-radius:50%;background:var(--muted);opacity:.35;animation:zdot 1.2s infinite}",
    ".dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}",
    "@keyframes zdot{0%,80%,100%{opacity:.35;transform:none}40%{opacity:1;transform:translateY(-3px)}}",
    "@media (prefers-reduced-motion:reduce){.dots i{animation:none;opacity:.6}}",
    ".typing .tl:empty{display:none}",
    // Suggestions and time slots: tinted pills.
    ".sugg{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0}",
    ".sugg button{background:var(--tint);color:var(--text);border:1px solid var(--tintline);border-radius:999px;padding:7px 13px;font-size:13.5px;font-weight:600;cursor:pointer;text-align:left;line-height:1.3;transition:background .15s,color .15s,border-color .15s}",
    ".sugg button:hover{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}",
    // Confirmation cards (bookings, callback requests)
    ".card{align-self:stretch;background:var(--surface);border:1px solid var(--tintline);border-radius:16px;padding:14px 15px;display:flex;flex-direction:column;gap:4px;box-shadow:0 6px 18px -8px rgba(0,0,0,.18)}",
    ".card b{font:700 14.5px/1.3 " + HEAD + ";margin-bottom:4px}.card div{font-size:13.5px;color:var(--muted)}",
    ".card .row{display:flex;gap:8px;margin-top:10px}",
    ".card button{border-radius:999px;padding:9px 16px;font:700 13.5px/1 " + HEAD + ";cursor:pointer}",
    ".card .ok{background:var(--accent);color:var(--on-accent);border:0}",
    ".card .chg{background:transparent;color:var(--text);border:1px solid var(--line)}",
    ".card button:disabled{opacity:.5;cursor:default}",
    ".card .st{margin-top:8px;font-weight:600;color:var(--text)}",
    // Consent: shown inside the chat surface, under the greeting.
    ".consent{padding:16px 14px;display:flex;flex-direction:column;gap:10px;font-size:13px;color:var(--muted);background:var(--canvas,var(--surface));flex:1;overflow-y:auto}",
    ".consent .sp{flex:1}",
    ".consent .note{background:var(--soft);border-radius:14px;padding:12px 14px;line-height:1.5}",
    ".consent .go{background:var(--accent);color:var(--on-accent);border:0;border-radius:999px;padding:13px 18px;font:700 14.5px/1 " + HEAD + ";cursor:pointer;width:100%}",
    ".consent a{color:var(--text);font-weight:600}",
    // Composer
    "form{padding:8px 12px 4px;background:var(--surface);flex:none}",
    ".box{display:flex;align-items:flex-end;gap:6px;background:var(--soft);border:1px solid transparent;border-radius:24px;padding:5px 5px 5px 15px;transition:border-color .15s,box-shadow .15s}",
    ".box:focus-within{border-color:var(--tintline);box-shadow:0 0 0 3px var(--tint)}",
    "textarea{flex:1;resize:none;border:0;background:transparent;padding:8px 0;font-size:14.5px;line-height:1.4;min-height:36px;max-height:120px;color:var(--text);outline:none}",
    "textarea::placeholder{color:var(--muted)}",
    ".send{flex:none;width:36px;height:36px;border-radius:50%;border:0;background:var(--accent);color:var(--on-accent);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:transform .15s,opacity .15s}",
    ".send:hover{transform:scale(1.06)}.send.idle,.send:disabled{opacity:.35;transform:none}.send:disabled{cursor:default}",
    ".foot{font-size:10.5px;color:var(--muted);text-align:center;padding:3px 0 9px;background:var(--surface);flex:none}"
  ].join("");

  var host = document.createElement("div");
  host.setAttribute("data-zorah", "");
  [["--brand", CFG.color], ["--accent", CFG.accent], ["--launch", CFG.launcher]].forEach(function (v) {
    host.style.setProperty(v[0], v[1]);
    host.style.setProperty(v[0] === "--brand" ? "--on-brand" : v[0] === "--accent" ? "--on-accent" : "--on-launch", onAccent(v[1]));
  });
  if (CFG.canvasSet) host.style.setProperty("--canvas", CFG.canvas);   // otherwise the chat uses the theme surface
  // Theme: light (default), dark, or auto (follows the visitor's system setting).
  var darkMq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function applyTheme() {
    var dark = CFG.theme === "dark" || (CFG.theme === "auto" && darkMq && darkMq.matches);
    dark ? host.setAttribute("data-theme", "dark") : host.removeAttribute("data-theme");
  }
  applyTheme();
  if (CFG.theme === "auto" && darkMq && darkMq.addEventListener) darkMq.addEventListener("change", applyTheme);
  var root = host.attachShadow({ mode: "open" });
  var svg = function (w, sw, body) { return "<svg width='" + w + "' height='" + w + "' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='" + sw + "' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + body + "</svg>"; };
  var MAIL = svg(19, 2, "<rect x='3' y='5' width='18' height='14' rx='2'/><path d='m3 7 9 6 9-6'/>");
  var UP = svg(15, 2, "<path d='M7 10v11H4V10zM7 10l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.1 21H7'/>");
  var DOWN = svg(15, 2, "<path d='M17 14V3h3v11zM17 14l-4 8a3 3 0 0 1-3-3v-4H4.5a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 5.9 3H17'/>");
  var CHAT = "<path d='M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z'/>";
  var ICON = svg(24, 2.2, CHAT);
  var CHEV = svg(24, 2.4, "<path d='m6 9 6 6 6-6'/>");
  var MIN = svg(20, 2.2, "<path d='m6 9 6 6 6-6'/>");
  var ARROW = svg(18, 2.6, "<path d='M12 19V5M5 12l7-7 7 7'/>");
  root.innerHTML =
    "<style>" + css + "</style>" +
    (CFG.teaser ? "<div class='teaser' role='button' tabindex='0' hidden><span class='tt'>" + esc(CFG.teaser) + "</span><button class='tx' type='button' aria-label='Dismiss'>&times;</button></div>" : "") +
    "<button class='launch" + (CFG.label ? "" : " icon") + (CFG.launcherAvatar ? " av" : "") + "' type='button' aria-label='" + esc(CFG.label || "Open chat") + "' aria-expanded='false'>" +
      (CFG.launcherAvatar ? "<img class='bdg' src='" + esc(CFG.launcherAvatar) + "' alt=''>" : "") +
      (CFG.perch ? "<span class='perch' aria-hidden='true'><img src='" + esc(CFG.perch) + "' alt=''>" +
        (CFG.perchBubble ? "<span class='pb'>" + esc(CFG.perchBubble) + "</span>" : "") + "</span>" : "") +
      (CFG.launcherAvatar ? "" : "<span class='i1'>" + ICON + "</span><span class='i2'>" + CHEV + "</span>") +
      (CFG.label ? "<span>" + esc(CFG.label) + "</span>" : "") + "</button>" +
    "<section class='panel' role='dialog' aria-label='" + esc(CFG.title) + " chat'>" +
      "<div class='grab' aria-hidden='true'></div>" +
      "<div class='head" + (CFG.header === "solid" ? " solid" : "") + "'><div class='who'>" +
        "<div class='ava'>" + (CFG.avatar ? "<img src='" + esc(CFG.avatar) + "' alt=''>" : "<span class='ph'>" + svg(19, 2.2, CHAT) + "</span>") + "<span class='on' title='Online'></span></div>" +
        "<div><b>" + esc(CFG.title) + (CFG.badge ? "<span class='badge'>" + esc(CFG.badge) + "</span>" : "") + "</b>" +
        "<span class='sub'>" + esc(CFG.subtitle || "Replies instantly") + "</span></div></div>" +
        "<div class='acts'>" + (CFG.supportEmail ? "<button class='ib mail' type='button' aria-label='Email support' title='Email support'>" + MAIL + "</button>" : "") +
        "<button class='ib x' type='button' aria-label='Close chat' title='Close'>" + MIN + "</button></div></div>" +
      "<div class='consent'></div>" +
      "<div class='log' aria-live='polite' hidden></div>" +
      "<form hidden><div class='box'><textarea rows='1' maxlength='1000' placeholder='" + esc(CFG.placeholder) + "' aria-label='Your question'></textarea>" +
        "<button class='send idle' type='submit' aria-label='Send'>" + ARROW + "</button></div></form>" +
      "<div class='foot'>Powered by Zorah · Zero1</div>" +
    "</section>";

  var $ = function (s) { return root.querySelector(s); };
  var launch = $(".launch"), panel = $(".panel"), log = $(".log"), form = $("form"), ta = $("textarea"), send = $(".send"), consentBox = $(".consent");
  var busy = false;
  var showSources = true;
  var genLabel = "";        // server can rename the "General information:" marker per client (tenant setting general_label)   // the server can turn citations off per client (tenant setting show_sources)
  var strip = function (t) { return showSources ? t : t.replace(/ ?(\[\d+\])+/g, "").replace(/ ?\[\d*$/, ""); };  // also hides a half-streamed "[1"
  var conversationId = store.get("conv");
  var sessionToken = store.get("sess");   // proves this browser owns the conversation (sent with follow-ups and Confirm)
  function setConv(id, tok) { conversationId = id; store.set("conv", id); if (tok !== undefined) { sessionToken = tok; store.set("sess", tok); } }
  var consented = store.get("consent") === "1";

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
  function inline(s) {
    return s.replace(/`([^`]+)`/g, "<code>$1</code>")
            .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
            .replace(/\[(\d+)\]/g, "<span class='cite'>[$1]</span>")
            .replace(/\b(https:\/\/[^\s<)]+[^\s<).,])/g, "<a href='$1' target='_blank' rel='noopener noreferrer'>$1</a>")
            .replace(/\b([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})\b/gi, "<a href='mailto:$1'>$1</a>");
  }
  function render(md) {
    var lines = esc(md).split("\n"), out = [], list = null, para = [];
    function fp() { if (para.length) { var t = para.join("<br>"); out.push(/^General information:/.test(t) ? "<div class='gen'>" + (genLabel ? inline(t).replace(/^General information:\s*/, "<b>" + esc(genLabel) + "</b><br>") : inline(t)) + "</div>" : "<p>" + inline(t) + "</p>"); para = []; } }
    function fl() { if (list) { out.push("<" + list.t + ">" + list.i.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</" + list.t + ">"); list = null; } }
    lines.forEach(function (l) {
      var ul = /^\s*[-*]\s+(.*)$/.exec(l), ol = /^\s*\d+\.\s+(.*)$/.exec(l);
      if (ul || ol) { fp(); var t = ul ? "ul" : "ol"; if (!list || list.t !== t) { fl(); list = { t: t, i: [] }; } list.i.push((ul || ol)[1]); }
      else if (!l.trim()) { fp(); fl(); }
      else { fl(); para.push(l); }
    });
    fp(); fl();
    return out.join("");
  }
  function add(cls, html) {
    var d = document.createElement("div");
    d.className = cls; d.innerHTML = html;
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }
  function mkTyping(t) {
    var d = add("typing", "<span class='dots'><i></i><i></i><i></i></span><span class='tl'></span>");
    d.setAttribute("aria-label", "Typing");
    d.querySelector(".tl").textContent = t || "";
    return d;
  }
  function sources(cites) {
    if (!cites || !cites.length) return "";
    var seen = {}, names = [];
    cites.forEach(function (c) { var n = c.title || "Help article"; if (!seen[n]) { seen[n] = 1; names.push(esc(n)); } });
    return "<div class='src'>Sources: " + names.join(" · ") + "</div>";
  }
  // Contact support: records the handoff (for the handoff-rate metric), then opens an email with a chat reference.
  function post(body) {
    if (!conversationId) return Promise.resolve();
    body.conversation_id = conversationId;
    return fetch(CFG.feedbackEndpoint, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "x-api-key": KEY }, body: JSON.stringify(body) }).catch(function () {});
  }
  function mailto(email) {
    var e = email || CFG.supportEmail;
    var ref = conversationId ? "\n\nChat reference: " + conversationId.slice(0, 8) : "";
    return "mailto:" + e + "?subject=" + encodeURIComponent(CFG.title + " question") + "&body=" + encodeURIComponent("Hi,\n\n" + ref);
  }
  function handoff(email) {
    post({ type: "handoff" });
    window.location.href = mailto(email);
  }
  function addFeedback(bubble, messageId) {
    if (!CFG.feedback || !bubble || !messageId) return;
    var row = document.createElement("div");
    row.className = "fb";
    row.innerHTML = "<span>Helpful?</span><button type='button' data-r='up' aria-label='Yes, helpful'>" + UP + "</button><button type='button' data-r='down' aria-label='Not helpful'>" + DOWN + "</button>";
    row.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        var r = b.getAttribute("data-r");
        post({ type: "rating", message_id: messageId, rating: r });
        row.innerHTML = r === "up" ? "<span>Thanks for the feedback.</span>"
          : "<span>Sorry about that." + (CFG.supportEmail ? " <a href='#'>Email support</a>" : "") + "</span>";
        var a = row.querySelector("a");
        if (a) a.addEventListener("click", function (e) { e.preventDefault(); handoff(); });
      });
    });
    bubble._fb = row;
    bubble.appendChild(row);
  }
  function supportLine(email) {
    var e = email || CFG.supportEmail;
    return e ? " You can also email <a href='mailto:" + esc(e) + "'>" + esc(e) + "</a>." : "";
  }

  // Booking UI: tappable times, and a confirmation card. Only the visitor's Confirm tap books (confirm function).
  function showSlots(d) {
    if (!d || !d.slots || !d.slots.length) return;
    var box = add("sugg slots", d.slots.map(function (x) { return "<button type='button'>" + esc(x.label) + "</button>"; }).join(""));
    box.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () { if (busy) return; ask("I'd like " + b.textContent + "."); });   // a full sentence keeps the reply language right
    });
  }
  function showCard(d) {
    if (!d || !d.action_id) return;
    log.querySelectorAll(".card .row").forEach(function (r) { r.remove(); });   // older proposals can't be confirmed anymore
    var card = add("card", "<b>" + esc(d.title || "Please confirm") + "</b>" + (d.lines || []).map(function (l) { return "<div>" + esc(l) + "</div>"; }).join("") +
      "<div class='row'><button class='ok' type='button'>" + esc(d.confirm_label || "Confirm") + "</button><button class='chg' type='button'>Change</button></div>");
    var row = card.querySelector(".row");
    function status(t) { row.remove(); var st = document.createElement("div"); st.className = "st"; st.textContent = t; card.appendChild(st); }
    card.querySelector(".chg").addEventListener("click", function () { if (busy) return; status(d.undone_label || "Not booked"); ask("I'd like to change something."); });
    card.querySelector(".ok").addEventListener("click", async function () {
      if (busy) return;
      busy = true; send.disabled = true;
      row.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
      var r = {}, okRes = false;
      try {
        var res = await fetch(CFG.confirmEndpoint, { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": KEY },
          body: JSON.stringify({ conversation_id: conversationId, action_id: d.action_id, session_token: sessionToken }) });
        r = await res.json().catch(function () { return {}; });
        okRes = res.ok && r.ok;
      } catch (e) {}
      busy = false; send.disabled = false;
      if (okRes) { status((d.done_label || "Booked") + (r.ref ? " · Ref " + r.ref : "")); if (r.message && !r.repeat) add("m b", render(r.message)); }
      else if (r.error === "busy") { row.querySelectorAll("button").forEach(function (b) { b.disabled = false; }); }
      else { status(d.undone_label || "Not booked"); add("m e", esc(r.message || "Sorry, that didn't go through.") + supportLine()); }
      log.scrollTop = log.scrollHeight;
    });
  }
  function showUi(ui) { if (ui.confirm) showCard(ui.confirm); else if (ui.slots) showSlots(ui.slots); }   // the card replaces the time buttons

  function showConsent() {
    consentBox.hidden = false; log.hidden = true; form.hidden = true;
    consentBox.innerHTML = "<div class='m b'><p>" + esc(CFG.greeting) + "</p></div>" +
      "<div class='sp'></div>" +
      "<div class='note'>" + esc(CFG.consent) + (CFG.privacyUrl ? " <a href='" + esc(CFG.privacyUrl) + "' target='_blank' rel='noopener noreferrer'>Privacy Policy</a>" : "") + "</div>" +
      "<button class='go' type='button'>Start chat</button>";
    if (pendingQ) {
      var pq = document.createElement("div"); pq.className = "m u";
      pq.textContent = pendingQ;
      consentBox.insertBefore(pq, consentBox.querySelector(".sp"));
    }
    consentBox.querySelector(".go").addEventListener("click", function () {
      consented = true; store.set("consent", "1"); showChat();
      if (pendingQ) { var q = pendingQ; pendingQ = null; askNow(q); }
    });
  }
  function showChat() {
    consentBox.hidden = true; log.hidden = false; form.hidden = false;
    if (!log.children.length) {
      add("m b", "<p>" + esc(CFG.greeting) + "</p>");
      if (CFG.suggestions.length && !conversationId) {
        var box = add("sugg", CFG.suggestions.map(function (q) { return "<button type='button'>" + esc(q) + "</button>"; }).join(""));
        box.querySelectorAll("button").forEach(function (b) {
          b.addEventListener("click", function () { if (busy) return; box.remove(); ask(b.textContent); });
        });
      }
    }
    setTimeout(function () { ta.focus(); }, 0);
  }

  // A question passed by the page (e.g. an "Ask" box) waits for consent if needed, then is sent.
  var pendingQ = null;
  function askNow(q) {
    var sg = log.querySelector(".sugg"); if (sg) sg.remove();
    if (busy) { ta.value = q; idle(); return; }
    ask(q);
  }
  function open(q) {
    q = typeof q === "string" ? q.trim().slice(0, 1000) : "";
    if (q && !consented) pendingQ = q;
    clearTimeout(closeTimer); panel.classList.remove("closing"); panel.style.transform = "";
    panel.classList.add("open"); launch.setAttribute("aria-expanded", "true"); launch.classList.add("hide", "on");
    hideTeaser(true); fit();
    consented ? showChat() : showConsent();
    if (q && consented) askNow(q);
  }
  var closeTimer = null;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function close() {
    if (!panel.classList.contains("open")) return;
    launch.setAttribute("aria-expanded", "false"); launch.classList.remove("on");
    panel.classList.add("closing");
    closeTimer = setTimeout(function () {
      panel.classList.remove("open", "closing"); panel.style.transform = ""; fit();
      launch.classList.remove("hide"); launch.focus();
    }, reduced ? 0 : 190);
  }
  // Phones: keep the sheet above the on-screen keyboard, and let the visitor drag it down to close.
  var small = window.matchMedia ? window.matchMedia("(max-width:480px)") : null;
  function fit() {
    var vv = window.visualViewport;
    if (!vv || !small || !small.matches || !panel.classList.contains("open")) { panel.style.top = panel.style.height = panel.style.bottom = ""; return; }
    panel.style.top = (vv.offsetTop + 12) + "px"; panel.style.height = (vv.height - 12) + "px"; panel.style.bottom = "auto";
    log.scrollTop = log.scrollHeight;
  }
  if (window.visualViewport) { window.visualViewport.addEventListener("resize", fit); window.visualViewport.addEventListener("scroll", fit); }
  (function drag() {
    var y0 = null, dy = 0;
    function start(e) { if (!small || !small.matches || e.target.closest("button")) return; y0 = e.clientY; dy = 0; panel.style.transition = "none"; }
    function move(e) { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); panel.style.transform = dy ? "translateY(" + dy + "px)" : ""; }
    function end() {
      if (y0 === null) return; y0 = null; panel.style.transition = "transform .2s ease";
      if (dy > 90) { panel.style.transform = "translateY(100%)"; setTimeout(function () { panel.style.transition = ""; close(); }, 180); }
      else { panel.style.transform = ""; setTimeout(function () { panel.style.transition = ""; }, 200); }
    }
    [$(".grab"), $(".head")].forEach(function (el) { el.addEventListener("pointerdown", start); });
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
  })();
  launch.addEventListener("click", function () { panel.classList.contains("open") ? close() : open(); });
  $(".x").addEventListener("click", close);
  var mailBtn = $(".mail"); if (mailBtn) mailBtn.addEventListener("click", function () { handoff(); });
  root.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

  async function ask(text, retried) {
    busy = true; send.disabled = true;
    log.querySelectorAll(".slots").forEach(function (b) { b.remove(); });
    if (!retried) add("m u", esc(text));
    var typing = mkTyping("");
    var body = { question: text, stream: true };
    if (conversationId) { body.conversation_id = conversationId; if (sessionToken) body.session_token = sessionToken; }
    else { body.consent = true; body.consent_text = CFG.consent; }
    var bubble = null;
    try {
      var res = await fetch(CFG.endpoint, { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": KEY }, body: JSON.stringify(body) });
      var streamed = (res.headers.get("content-type") || "").indexOf("text/event-stream") === 0;
      if (!streamed) {
        // Errors before the answer starts come back as JSON with a status code.
        var data = await res.json().catch(function () { return {}; });
        typing.remove();
        if (res.status === 428) { consented = false; store.set("consent", null); showConsent(); return; }
        if (res.status === 404 && conversationId && !retried) { setConv(null, null); return ask(text, true); }
        if (res.status === 429) { add("m e", "You're sending messages quickly. Please wait a minute and try again." + supportLine(data.support_email)); return; }
        if (!res.ok || typeof data.answer !== "string") { add("m e", "Sorry, something went wrong." + supportLine(data.support_email)); return; }
        if (data.conversation_id) setConv(data.conversation_id, data.session_token);
        if (data.show_sources === false) showSources = false;
        if (data.general_label) genLabel = String(data.general_label);
        addFeedback(add("m b", render(strip(data.answer)) + (showSources ? sources(data.citations) : "")), data.message_id);
        showUi({ slots: data.slots, confirm: data.confirm });
        return;
      }
      // Streaming: text appears as it is written; sources are added when it finishes.
      var reader = res.body.getReader(), dec = new TextDecoder(), buf = "", answer = "", tail = "", finished = false, pending = false, ui = {};
      function paint() {
        pending = false;
        if (!bubble && !answer && !finished) return;   // nothing to show yet (e.g. right after a reset)
        if (!bubble) { typing.remove(); bubble = add("m b", ""); }
        var nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
        bubble.innerHTML = render(strip(answer)) + tail;
        if (bubble._fb) bubble.appendChild(bubble._fb);   // keep the feedback row across late repaints
        if (nearBottom) log.scrollTop = log.scrollHeight;
      }
      function handle(event, d) {
        if (event === "meta") {
          if (d.show_sources === false) showSources = false;
          if (d.general_label) genLabel = String(d.general_label);
          if (d.conversation_id) setConv(d.conversation_id, d.session_token);
        }
        else if (event === "delta") { answer += d.t || ""; if (!pending) { pending = true; setTimeout(paint, 30); } }
        else if (event === "status") { typing.querySelector(".tl").textContent = d.text || "Working on it…"; }
        else if (event === "reset") { answer = d.text || ""; if (bubble) { if (answer) paint(); else { bubble.remove(); bubble = null; typing = mkTyping(typing.querySelector(".tl").textContent); } } }
        else if (event === "slots" || event === "confirm") { ui[event] = d; }
        else if (event === "done") { finished = true; tail = showSources ? sources(d.citations) : ""; paint(); addFeedback(bubble, d.message_id); showUi(ui); log.scrollTop = log.scrollHeight; }
        else if (event === "error") {
          finished = true; typing.remove();
          if (bubble && !answer) bubble.remove();
          add("m e", "Sorry, something went wrong." + supportLine(d.support_email));
        }
      }
      for (;;) {
        var r = await reader.read();
        if (r.done) break;
        buf += dec.decode(r.value, { stream: true });
        var i;
        while ((i = buf.indexOf("\n\n")) >= 0) {
          var chunk = buf.slice(0, i); buf = buf.slice(i + 2);
          var ev = "message", dl = [];
          chunk.split("\n").forEach(function (l) { if (l.indexOf("event:") === 0) ev = l.slice(6).trim(); else if (l.indexOf("data:") === 0) dl.push(l.slice(5).trim()); });
          if (!dl.length) continue;
          try { handle(ev, JSON.parse(dl.join(""))); } catch (e) {}
        }
      }
      if (!finished) {
        typing.remove();
        add("m e", (answer ? "The answer was cut off." : "Sorry, something went wrong.") + supportLine());
      }
    } catch (err) {
      typing.remove();
      add("m e", (bubble ? "The connection dropped before the answer finished." : "Couldn't connect. Check your connection and try again.") + supportLine());
    } finally {
      busy = false; send.disabled = false; ta.focus();
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = ta.value.trim();
    if (!t || busy) return;
    ta.value = ""; ta.style.height = ""; idle();
    var sg = log.querySelector(".sugg"); if (sg) sg.remove();
    ask(t);
  });
  ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  function idle() { send.classList.toggle("idle", !ta.value.trim()); }
  ta.addEventListener("input", function () { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 120) + "px"; idle(); });

  // One-time prompt so visitors notice they can ask. Shown once per browser session, never while the chat is open.
  var teaser = $(".teaser");
  function hideTeaser(remember) {
    if (teaser) teaser.hidden = true;
    launch.classList.remove("teasing");
    if (remember) store.set("teased", "1");
  }
  if (teaser) {
    teaser.addEventListener("click", function (e) { if (e.target.closest(".tx")) return; open(); });
    teaser.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    teaser.querySelector(".tx").addEventListener("click", function (e) { e.stopPropagation(); hideTeaser(true); });
    var tt = teaser.querySelector(".tt");
    // With an avatar badge, the bubble sits at about 2 o'clock from Neil's head (measured, so it follows
    // data-mobile-offset and the label width), kept on screen, with its tail pointing back at the head.
    function placeTeaser() {
      if (!CFG.launcherAvatar) return;
      teaser.classList.add("clock");
      var r = launch.getBoundingClientRect(), b = launch.querySelector(".bdg").getBoundingClientRect();
      teaser.style.left = "0px"; teaser.style.right = "auto";   // measure at full width before placing
      var headX = b.left + b.width / 2, w = teaser.offsetWidth;
      var left = Math.max(8, Math.min(headX + 22, window.innerWidth - w - 8));
      teaser.style.left = left + "px"; teaser.style.right = "auto";
      teaser.style.bottom = (window.innerHeight - b.top + 4) + "px";
      teaser.style.setProperty("--tail", Math.max(10, Math.min(w - 24, headX + 8 - left)) + "px");
    }
    function showTeaser() {
      if (panel.classList.contains("open") || store.get("teased") === "1") return;
      if (host.hasAttribute("data-away")) { setTimeout(showTeaser, 1000); return; }   // wait until the launcher is back
      if (CFG.teaserIntro) tt.textContent = CFG.teaserIntro;
      teaser.hidden = false; placeTeaser(); launch.classList.add("nudge", "teasing");
      if (CFG.teaserIntro) setTimeout(function () { tt.textContent = CFG.teaser; placeTeaser(); }, CFG.teaserIntroMs);
    }
    window.addEventListener("resize", function () { if (!teaser.hidden) placeTeaser(); });
    if (store.get("teased") !== "1" && store.get("consent") !== "1") setTimeout(showTeaser, CFG.teaserDelay);
  }

  // Hide the launcher on small screens while the page's own ask box is visible, so the two don't overlap.
  function watchAway() {
    var el = CFG.hideWhile && document.querySelector(CFG.hideWhile);
    if (!el || !window.IntersectionObserver) return;
    var small = window.matchMedia("(max-width:" + CFG.mobileWidth + "px)");
    var seen = false;
    function apply() { (small.matches && seen && !panel.classList.contains("open")) ? host.setAttribute("data-away", "") : host.removeAttribute("data-away"); }
    new IntersectionObserver(function (es) { seen = es[0].isIntersecting; apply(); }, { threshold: 0.15 }).observe(el);
    if (small.addEventListener) small.addEventListener("change", apply);
  }
  function mount() { document.body.appendChild(host); watchAway(); }
  document.body ? mount() : document.addEventListener("DOMContentLoaded", mount);

  window.Zorah = { _loaded: true, open: open, close: close };
})();
