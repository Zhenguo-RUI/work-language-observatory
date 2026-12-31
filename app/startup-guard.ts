// This listener must execute even if the framework runtime itself fails.
// Only retry failed same-origin build assets. Never replay a fetch, reload
// the document, read an input, or attach a JD to an error report.
export const startupGuard = String.raw`
(function () {
  if (location.pathname !== "/" && location.pathname.indexOf("/reader/") !== 0) return;
  var failures = new Map(), retried = new Set(), loading = new Set(), mounted = false, sequence = 0;
  function display() {
    var notice = document.querySelector("[data-wlo-recovery]");
    if (!notice) return;
    notice.hidden = failures.size === 0;
    notice.querySelector("button").onclick = retryAll;
  }
  function retry(url) {
    var original = failures.get(url);
    if (!original || loading.has(url)) return;
    if (!navigator.onLine) { display(); return; }
    loading.add(url);
    // WebKit can retain a failed preload in the document's memory cache.
    // Use a new request key for this exact static build file only.
    var recovery = new URL(url);
    recovery.searchParams.set("wlo-retry", String(++sequence));
    var css = original.tagName === "LINK";
    var asset = document.createElement(css ? "link" : "script");
    asset.onload = function () { loading.delete(url); failures.delete(url); display(); };
    asset.onerror = function () { loading.delete(url); asset.remove(); display(); };
    asset.setAttribute("data-wlo-retry", "");
    if (css) {
      asset.rel = "stylesheet";
      asset.href = recovery.href;
      original.insertAdjacentElement("afterend",asset);
    } else {
      asset.async = true;
      asset.src = recovery.href;
      document.head.appendChild(asset);
    }
  }
  function retryAll() { failures.forEach(function (_,url) { retry(url); }); }
  function failed(event) {
    var el = event.target;
    if (!el || !el.tagName || el.hasAttribute("data-wlo-retry")) return;
    var script = el.tagName === "SCRIPT" && !mounted && !el.noModule;
    var style = el.tagName === "LINK" && el.rel === "stylesheet";
    if (!script && !style) return;
    var url = script ? el.src : el.href;
    if (url.indexOf(location.origin+"/_next/static/") !== 0 || retried.has(url)) return;
    retried.add(url);
    failures.set(url,el);
    setTimeout(function () { retry(url); },350);
  }
  window.addEventListener("error",failed,true);
  window.addEventListener("online",retryAll);
  window.addEventListener("wlo:mounted",function () {
    mounted = true;
    failures.forEach(function (el,url) { if (el.tagName === "SCRIPT") failures.delete(url); });
    display();
  },{once:true});
  document.addEventListener("DOMContentLoaded",function () {
    // A parser-blocking stylesheet can fail before this inline listener runs.
    // Only inspect same-origin Next styles, never cross-origin sheets.
    document.querySelectorAll('link[rel="stylesheet"][href]').forEach(function (link) {
      if (link.href.indexOf(location.origin+"/_next/static/") !== 0) return;
      try { if (link.sheet && link.sheet.cssRules.length) return; } catch (_) {}
      failed({target:link});
    });
    if (failures.size) display();
  });
})();`;
