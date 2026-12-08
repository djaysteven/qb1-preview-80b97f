(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mobileMQ = window.matchMedia("(orientation: portrait)"); // portrait = 720x1280 reel, landscape = 1080p reel

  /* ---------- background video (lazy, media-query source, reduced-motion = poster only) ---------- */
  var v = document.getElementById("heroVideo");
  // Preview-only variants (not linked anywhere): ?hero=intro swaps the hero background to Quinten's new intro film.
  var qs = new URLSearchParams(location.search);
  if (v && qs.get("hero") === "intro") {
    v.dataset.mobileMp4 = "media/qb-intro-720p.mp4"; v.dataset.desktopMp4 = "media/qb-intro-1080p.mp4";
    v.dataset.mobileWebm = ""; v.dataset.desktopWebm = "";
    document.querySelectorAll(".hero-poster source, .hero-poster img").forEach(function (el) {
      if (el.tagName === "SOURCE") el.srcset = "media/qb-intro-poster-720p.jpg"; else el.src = "media/qb-intro-poster-1080p.jpg";
    });
  }
  var saveData = navigator.connection && navigator.connection.saveData;
  function tryPlay() {
    if (!v || !v.dataset.loaded) return;
    v.muted = true; v.defaultMuted = true;
    var p = v.play(); if (p && p.catch) p.catch(function () { armGesture(); });
  }
  var armed = false;
  function armGesture() { // iOS Low Power Mode etc. block autoplay: start on first touch/scroll instead
    if (armed) return; armed = true;
    var go = function () { tryPlay(); ["touchstart","pointerdown","scroll","keydown"].forEach(function (e) { window.removeEventListener(e, go, true); }); armed = false; };
    ["touchstart","pointerdown","scroll","keydown"].forEach(function (e) { window.addEventListener(e, go, { capture: true, passive: true }); });
  }
  function loadVideo() {
    if (!v || saveData) return; // video plays even with Reduce Motion on (user wants the reel visible); particles still respect it
    var m = mobileMQ.matches ? "mobile" : "desktop";
    if (v.dataset.loaded === m) return;
    v.dataset.loaded = m;
    v.muted = true; v.defaultMuted = true;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); v.setAttribute("autoplay", "");
    v.preload = "auto";
    v.innerHTML = "";
    [["mp4", "video/mp4"], ["webm", "video/webm"]].forEach(function (t) { // MP4 first: most reliable on iPhone Safari
      var u = v.dataset[m + t[0].charAt(0).toUpperCase() + t[0].slice(1)]; if (!u) return; var s = document.createElement("source"); s.src = u; s.type = t[1]; v.appendChild(s);
    });
    v.load();
    tryPlay();
  }
  if (v) {
    v.addEventListener("playing", function () { v.classList.add("is-playing"); });
    v.addEventListener("canplay", tryPlay);
    if (document.readyState !== "loading") loadVideo(); else document.addEventListener("DOMContentLoaded", loadVideo);
    mobileMQ.addEventListener && mobileMQ.addEventListener("change", loadVideo);
    document.addEventListener("visibilitychange", function () {
      if (!v.dataset.loaded) return;
      if (document.hidden) v.pause(); else tryPlay();
    });
  }

  /* ---------- logo particle buttons ---------- */
  // Default (Final Beta 1): Quinten's original QB1 RACING logo (assets/logo-original/), traced logo as fallback.
  var LOGO_SOURCES = ["assets/logo-original/qb1-racing-original.png", "assets/logo.svg", "assets/logo-placeholder.svg"];
  // Comparison-only switch: ?logo=traced shows the old auto-traced logo.
  if (qs.get("logo") === "traced") {
    LOGO_SOURCES = ["assets/logo.svg", "assets/logo-placeholder.svg"];
    var hl = document.getElementById("heroLogo"), hi = hl && hl.querySelector(".hero-logo-img");
    if (hi) { hi.src = LOGO_SOURCES[0]; hi.width = 2664; hi.height = 680; }
    if (hl) hl.style.aspectRatio = "2664 / 680";
  }
  var fxs = [];
  var heroEl = document.getElementById("heroLogo");
  function heroStatic() { if (heroEl) heroEl.classList.remove("fx-ready"); } // fall back to the plain <img>
  if (heroEl && (window.HeroFX || window.LogoFX)) {
    var srcs = window.LogoFX ? window.LogoFX.loadLogo(LOGO_SOURCES) : Promise.resolve(null);
    srcs.then(function (img) {
      if (!img) return;
      try {
        var cv = heroEl.querySelector("canvas.hero-fx");
        if (!cv) return;
        var hfx;
        if (window.HeroFX) {
          hfx = new window.HeroFX(cv, img, { bleedFX: 0.40 / 1.80, bleedFY: 1.30 / 3.60 });
          window.HeroFX.bind(heroEl, hfx, heroEl.closest(".hero") || heroEl);
        } else {
          hfx = new window.LogoFX(cv, img, { bleedFX: 0.40 / 1.80, bleedFY: 1.30 / 3.60 });
          window.LogoFX.bindStage(heroEl, hfx);
        }
        fxs.push(hfx);
        heroEl.classList.add("fx-ready");
        window.QB1_heroFX = hfx;
      } catch (err) { heroStatic(); if (window.console) console.warn("hero fx disabled:", err); }
    }).catch(heroStatic);
    // Header name lettering (vector from Quinten's PDF): same Igloo-style particle effect as the logo, sampled at 3x for the thin script
    var nameEl = document.getElementById("nameLogo");
    if (nameEl && window.HeroFX && window.LogoFX) {
      window.LogoFX.loadLogo(["assets/name/quinten-bossche-name-2667.png", "assets/name/quinten-bossche-name.svg"]).then(function (nimg) {
        if (!nimg) return;
        try {
          var ncv = nameEl.querySelector("canvas.hero-fx");
          var nfx = new window.HeroFX(ncv, nimg, { bleedFX: 0.40 / 1.80, bleedFY: 1.30 / 3.60, rim: false, sampleQ: 3 });
          window.HeroFX.bind(nameEl, nfx, nameEl.closest(".hero") || nameEl);
          fxs.push(nfx); nameEl.classList.add("fx-ready"); window.QB1_nameFX = nfx;
        } catch (err) { nameEl.classList.remove("fx-ready"); if (window.console) console.warn("name fx disabled:", err); }
      });
    }
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { fxs.forEach(function (f) { try { f.resize(); } catch (e) {} }); }, 150); });
  }
  // On touch, let the scatter play briefly before scrolling to the section.
  document.querySelectorAll(".fx-btn").forEach(function (btn) {
    var touch = false;
    btn.addEventListener("pointerdown", function (e) { touch = e.pointerType !== "mouse"; });
    btn.addEventListener("click", function (e) {
      var id = btn.getAttribute("href"); var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var go = function () { target.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth" }); history.replaceState(null, "", id); target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true }); };
      // Touch: let the glow show for a beat before scrolling.
      if (touch && !reduce.matches) { btn.classList.add("tapped"); setTimeout(function () { go(); btn.classList.remove("tapped"); }, 260); }
      else go();
      touch = false;
    });
  });

  /* ---------- YouTube gallery (facade: no iframe until click) ---------- */
  var grid = document.getElementById("videoGrid");
  var vids = window.QB1_VIDEOS || [];
  function fmtDate(d) { try { return new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return d; } }
  if (grid) vids.forEach(function (x) {
    var li = document.createElement("li");
    var b = document.createElement("button");
    b.type = "button"; b.className = "vcard"; b.dataset.id = x.id; b.dataset.title = x.title;
    b.setAttribute("aria-label", "Play video: " + x.title + " (" + fmtDate(x.date) + ")");
    b.innerHTML = '<span class="vthumb"><img loading="lazy" decoding="async" width="480" height="360" alt="" src="https://i.ytimg.com/vi/' + x.id + '/hqdefault.jpg"><span class="vplay" aria-hidden="true"></span>' +
      (x.tag ? '<span class="vtag" aria-hidden="true"></span>' : "") + '</span><span class="vmeta"><span class="vtitle"></span><span class="vdate"></span></span>';
    b.querySelector(".vtitle").textContent = x.title;
    b.querySelector(".vdate").textContent = fmtDate(x.date);
    if (x.tag) b.querySelector(".vtag").textContent = x.tag;
    li.appendChild(b); grid.appendChild(li);
  });

  var modal = document.getElementById("videoModal");
  var frame = document.getElementById("modalFrame");
  var titleEl = document.getElementById("modalTitle");
  var lastFocus = null;
  function focusables() { return Array.prototype.filter.call(modal.querySelectorAll('button, [href], iframe, [tabindex]:not([tabindex="-1"])'), function (el) { return !el.hasAttribute("disabled"); }); }
  function openVideo(id, title) {
    lastFocus = document.activeElement;
    titleEl.textContent = title;
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&playsinline=1&rel=0&modestbranding=1";
    f.title = title; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    frame.innerHTML = ""; frame.appendChild(f);
    modal.hidden = false; document.body.classList.add("scroll-lock");
    if (v && !v.paused) { v.pause(); v.dataset.resume = "1"; }
    modal.querySelector(".modal-close").focus();
  }
  function closeVideo() {
    if (modal.hidden) return;
    frame.innerHTML = "";                 // removing the iframe stops playback
    modal.hidden = true; document.body.classList.remove("scroll-lock");
    if (v && v.dataset.resume) { delete v.dataset.resume; tryPlay(); }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (grid) grid.addEventListener("click", function (e) { var b = e.target.closest(".vcard"); if (b) openVideo(b.dataset.id, b.dataset.title); });
  if (modal) {
    modal.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeVideo(); });
    document.addEventListener("keydown", function (e) {
      if (modal.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeVideo(); return; }
      if (e.key === "Tab") {             // focus trap
        var f = focusables(); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  // Focus guard: if focus escapes the open dialog (e.g. tabbing out of the YouTube iframe), pull it back.
  document.addEventListener("focusin", function (e) {
    if (modal && !modal.hidden && !modal.contains(e.target)) modal.querySelector(".modal-close").focus();
  });
  window.QB1 = { openVideo: openVideo, closeVideo: closeVideo };
})();
