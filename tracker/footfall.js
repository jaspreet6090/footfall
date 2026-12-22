/*! Footfall tracker | (c) 2026 Jaspreet Singh | MIT License | https://jaspreet.dev */
/**
 * Footfall tracker. Privacy-friendly analytics: no cookies, no localStorage ids,
 * no fingerprinting. Built into public/script.js by scripts/build-tracker.mjs.
 *
 * <script defer data-site="example.com" src="https://YOUR-FOOTFALL/script.js"></script>
 *
 * Options (attributes on the script tag):
 *   data-site             domain registered in Footfall (default: current hostname)
 *   data-api              event endpoint (default: <script origin>/api/event); use for a first-party proxy
 *   data-allow-localhost  also track on localhost (off by default so dev traffic stays out)
 *   data-outbound-links   track clicks on links to other sites as "Outbound Link"
 *
 * Custom events:  footfall("Signup", { props: { plan: "pro" } })
 * Click events:   <button data-footfall-event="Signup">
 * Ignore yourself: localStorage.footfall_ignore = "true" in your browser's console.
 */
(function () {
  "use strict";

  var w = window;
  var doc = document;
  var loc = w.location;
  var nav = w.navigator;
  var script = doc.currentScript || doc.querySelector('script[data-site], script[src*="/script.js"]');
  if (!script) return;

  var domain = script.getAttribute("data-site") || loc.hostname.replace(/^www\./, "");
  var endpoint = script.getAttribute("data-api") || new URL(script.src, loc.href).origin + "/api/event";
  var allowLocalhost = script.hasAttribute("data-allow-localhost");
  var trackOutbound = script.hasAttribute("data-outbound-links");

  var currentPath = null; // pathname of the page being viewed
  var currentUrl = null; // full url of the page being viewed
  var engagedMs = 0; // visible time on the current page not yet reported
  var visibleSince = null;

  function ignoreReason() {
    if (!allowLocalhost && /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(loc.hostname)) return "localhost";
    if (loc.protocol === "file:") return "file";
    if (nav.webdriver || w._phantom || w.__nightmare || w.Cypress) return "automation";
    try {
      if (w.localStorage.getItem("footfall_ignore") === "true") return "footfall_ignore";
    } catch {
      /* storage blocked: keep tracking */
    }
    return null;
  }

  function send(name, opts) {
    opts = opts || {};
    var reason = ignoreReason();
    if (reason) {
      if (w.console && console.debug) console.debug("[footfall] ignored " + name + ": " + reason);
      if (opts.callback) opts.callback();
      return;
    }

    var payload = { n: name, u: opts.url || loc.href, d: domain, r: doc.referrer || null, w: w.innerWidth };
    if (opts.props) payload.p = opts.props;
    if (opts.engagedMs != null) payload.e = opts.engagedMs;
    var body = JSON.stringify(payload);

    // text/plain keeps this a "simple" CORS request: no preflight round trip.
    if (opts.beacon && nav.sendBeacon && nav.sendBeacon(endpoint, body)) {
      if (opts.callback) opts.callback();
      return;
    }
    var done = function () {
      if (opts.callback) opts.callback();
    };
    if (w.fetch) {
      fetch(endpoint, {
        method: "POST",
        body: body,
        keepalive: true, // survives the page unloading (e.g. outbound link clicks)
        headers: { "Content-Type": "text/plain" },
        credentials: "omit",
      }).then(done, done);
    }
  }

  // --- Engaged time: how long the page was actually visible ---------------
  function startVisible() {
    if (doc.visibilityState === "visible" && visibleSince === null) visibleSince = Date.now();
  }
  function stopVisible() {
    if (visibleSince !== null) {
      engagedMs += Date.now() - visibleSince;
      visibleSince = null;
    }
  }
  function flushEngagement() {
    stopVisible();
    if (currentUrl && engagedMs >= 1000) {
      send("engagement", { url: currentUrl, engagedMs: Math.min(engagedMs, 86400000), beacon: true });
    }
    engagedMs = 0;
  }
  doc.addEventListener("visibilitychange", function () {
    if (doc.visibilityState === "hidden") flushEngagement();
    else startVisible();
  });
  w.addEventListener("pagehide", flushEngagement);

  // --- Pageviews, including single-page-app navigations --------------------
  function pageview() {
    if (loc.pathname === currentPath) return; // query/hash changes are the same page
    if (currentUrl) flushEngagement(); // report time spent on the previous page
    currentPath = loc.pathname;
    currentUrl = loc.href;
    send("pageview");
    startVisible();
  }

  var history = w.history;
  if (history && history.pushState) {
    var wrap = function (method) {
      var original = history[method];
      history[method] = function () {
        var result = original.apply(this, arguments);
        pageview();
        return result;
      };
    };
    wrap("pushState");
    wrap("replaceState");
    w.addEventListener("popstate", pageview);
  }

  // --- Declarative click events and outbound links -------------------------
  doc.addEventListener(
    "click",
    function (event) {
      var target = event.target;
      if (!target || !target.closest) return;

      var tagged = target.closest("[data-footfall-event]");
      if (tagged) send(tagged.getAttribute("data-footfall-event"));

      if (trackOutbound) {
        var link = target.closest("a[href]");
        if (link && link.host && link.host !== loc.host && /^https?:$/.test(link.protocol)) {
          send("Outbound Link", { props: { url: link.href } });
        }
      }
    },
    true,
  );

  // --- Public API: footfall(name, { props, callback }) ---------------------
  var queued = (w.footfall && w.footfall.q) || [];
  w.footfall = function (name, options) {
    options = options || {};
    send(String(name), { props: options.props, callback: options.callback });
  };
  for (var i = 0; i < queued.length; i++) w.footfall.apply(w, queued[i]);

  // Prerendered pages (speculation rules) count once the user actually sees them.
  if (doc.prerendering) {
    doc.addEventListener("prerenderingchange", pageview, { once: true });
  } else {
    pageview();
  }
})();
