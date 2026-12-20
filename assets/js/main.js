/*
 * The settings file is loaded with a unique address on every visit. The host tells browsers they
 * may keep files for an hour or more, and a stale copy would show an old version number and date.
 */
(function loadSettings() {
  var started = false;
  function go() { if (!started) { started = true; start(); } }
  var s = document.createElement("script");
  s.src = "assets/js/config.js?t=" + Date.now();
  s.onload = go;
  s.onerror = go; // no settings: the page still works with the defaults in the HTML
  document.head.appendChild(s);
  setTimeout(go, 4000); // very slow network: don't hold the page back
})();

function start() {
  "use strict";

  var cfg = window.RICHBAKE_DOWNLOAD || {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var setText = function (sel, value) { if (value) $$(sel).forEach(function (el) { el.textContent = value; }); };

  /* ---------- Which device is this? ---------- */
  var ua = navigator.userAgent || "";
  var isAndroid = /Android/i.test(ua);
  // iPadOS reports itself as a Mac; touch support gives it away.
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var device = isAndroid ? "android" : isIOS ? "ios" : "desktop";
  document.body.setAttribute("data-device", device);

  // Facebook / Instagram / some other in-app browsers can block file downloads.
  if (isAndroid && /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly/i.test(ua)) {
    $(".notice--inapp").hidden = false;
  }

  /* ---------- Fill in the settings ---------- */
  function formatDate(iso) {
    var parts = String(iso || "").split("-");
    if (parts.length !== 3) return iso;
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return Number(parts[2]) + " " + months[Number(parts[1]) - 1] + " " + parts[0];
  }

  setText(".js-version", cfg.version);
  setText(".js-updated", formatDate(cfg.updated));
  setText(".js-min-android", cfg.minAndroid);
  setText(".js-file-name", cfg.fileName);
  setText(".js-support-name", cfg.supportName);
  setText(".js-company", cfg.companyName);
  setText(".js-year", String(new Date().getFullYear()));
  if (cfg.version) setText(".js-final-meta", "Version " + cfg.version + " · Free");

  function showSize(label) {
    setText(".js-size", label);
    setText(".js-sticky-meta", "Android · " + label + " · Free");
  }

  var apkUrl = cfg.apkUrl || "downloads/RichBake-Go.apk";
  $$(".js-download").forEach(function (a) {
    a.setAttribute("href", apkUrl);
    a.setAttribute("download", cfg.fileName || "RichBake-Go.apk");
    a.setAttribute("type", "application/vnd.android.package-archive");
  });

  /* ---------- Contact details ---------- */
  var hasContact = false;
  if (cfg.supportPhone) {
    var call = $(".js-support-call");
    call.href = "tel:" + cfg.supportPhone.replace(/[^\d+]/g, "");
    setText(".js-support-phone", cfg.supportPhone);
    call.hidden = false;
    hasContact = true;
  }
  if (cfg.supportWhatsApp) {
    var wa = $(".js-support-wa");
    wa.href = "https://wa.me/" + cfg.supportWhatsApp.replace(/\D/g, "") +
      "?text=" + encodeURIComponent("Hello, I need help installing RichBake Go.");
    wa.hidden = false;
    hasContact = true;
  }
  $(".js-support").hidden = !hasContact;

  /* ---------- File size, and whether the file is there at all ---------- */
  var sameSite = false;
  try { sameSite = new URL(apkUrl, location.href).origin === location.origin; } catch (e) { /* old browser */ }

  if (cfg.size) {
    showSize(cfg.size);
  } else {
    $(".js-size-item").hidden = true;
  }

  if (sameSite && /^https?:$/.test(location.protocol) && window.fetch) {
    fetch(apkUrl, { method: "HEAD", cache: "no-store" }).then(function (res) {
      if (res.status === 404) {
        $(".unavailable").hidden = false;
        $$(".js-download").forEach(function (a) {
          a.setAttribute("aria-disabled", "true");
          a.style.opacity = ".5";
          a.style.pointerEvents = "none";
        });
        return;
      }
      var bytes = Number(res.headers.get("content-length"));
      if (!cfg.size && bytes > 0) {
        showSize(Math.round(bytes / 1048576) + " MB");
        $(".js-size-item").hidden = false;
      }
    }).catch(function () { /* offline or blocked: leave the page as it is */ });
  }

  /* ---------- After tapping Download ---------- */
  var toast = $(".toast");
  var toastTimer;
  function hideToast() { toast.hidden = true; }
  $(".toast__close").addEventListener("click", hideToast);
  toast.addEventListener("click", function (e) { if (e.target.closest("a")) hideToast(); });

  $$(".js-download").forEach(function (a) {
    a.addEventListener("click", function () {
      toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(hideToast, 12000);
      $$(".step").forEach(function (s) { s.classList.remove("is-next"); });
      var next = $("#step-2");
      if (next) next.classList.add("is-next");
    });
  });

  /* ---------- QR code (computers only) ---------- */
  var pageUrl = location.href.split("#")[0];
  function drawQr() {
    var box = $(".js-qr");
    if (!box || typeof window.qrcode !== "function" || !/^https?:$/.test(location.protocol)) {
      if (box) box.parentNode.querySelector("span").textContent = "Open this page's link on your Android phone.";
      if (box) box.hidden = true;
      return;
    }
    var qr = window.qrcode(0, "M");
    qr.addData(pageUrl);
    qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })
      .replace(/fill="black"/g, 'fill="#4A1100"');
  }
  if (device === "desktop") drawQr();

  var copyBtn = $(".js-copy");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var label = $(".js-copy-label");
      var done = function () {
        label.textContent = "Link copied";
        setTimeout(function () { label.textContent = "Copy link"; }, 2200);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(pageUrl).then(done, function () { window.prompt("Copy this link:", pageUrl); });
      } else {
        window.prompt("Copy this link:", pageUrl);
      }
    });
  }

  /* ---------- Sticky download bar on phones ---------- */
  var sticky = $(".sticky-cta");
  var heroCta = $(".cta--android");
  var finalCta = $(".cta-final");
  if (sticky && heroCta && "IntersectionObserver" in window) {
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target === heroCta ? "hero" : "final"] = e.isIntersecting; });
      var show = !visible.hero && !visible.final;
      sticky.classList.toggle("is-shown", show);
      sticky.setAttribute("aria-hidden", show ? "false" : "true");
      var link = $("a", sticky);
      if (link) link.tabIndex = show ? 0 : -1;
    });
    io.observe(heroCta);
    if (finalCta) io.observe(finalCta);
  }

  /* ---------- Gentle reveal on scroll ---------- */
  var revealItems = $$(".feature, .step, .update, .faq details, .tip");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    revealItems.forEach(function (el, i) {
      el.classList.add("reveal");
      el.style.transitionDelay = (i % 3) * 70 + "ms";
    });
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); ro.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    revealItems.forEach(function (el) { ro.observe(el); });
  }
}
