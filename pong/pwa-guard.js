// pwa-guard.js: Chrome-only gate + "only show content inside the installed app".
// Loaded in <head> of every page. data-role="install" on the install page,
// data-role="content" (default) everywhere else.
(function () {
  var START = 'play.html';                    // page the installed app opens to
  var me = document.currentScript;
  var role = (me && me.getAttribute('data-role')) || 'content';
  var base = me && me.src ? new URL('.', me.src).href : new URL('.', location.href).href;

  var ua = navigator.userAgent;
  var isIOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  var brands = ((navigator.userAgentData && navigator.userAgentData.brands) || [])
    .map(function (b) { return b.brand; });

  var isChrome;
  if (isIOS) {
    isChrome = /CriOS/.test(ua) || typeof window.__gCrWeb !== 'undefined';
  } else if (brands.length) {
    isChrome = brands.indexOf('Google Chrome') !== -1;
  } else {
    isChrome = /Chrome\/\d/.test(ua) &&
      !/Edg|OPR|SamsungBrowser|YaBrowser|Vivaldi|Brave|UCBrowser|Whale|DuckDuckGo/.test(ua);
  }

  var standalone = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay']
    .some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches; }) ||
    navigator.standalone === true;

  // On iPhone the installed app runs outside Chrome, so standalone on iOS is trusted.
  var inApp = standalone && (isChrome || isIOS);

  window.PWA_ENV = {
    isIOS: isIOS, isAndroid: isAndroid, isChrome: isChrome,
    standalone: standalone, inApp: inApp,
    allowed: isChrome || inApp, base: base, start: START
  };

  if (role === 'content') {
    if (!inApp) {
      // Opened in a normal browser tab: send them to the install page.
      // The page stays hidden (see #pwa-lock) while it leaves.
      location.replace(base + 'index.html');
      return;
    }
    var lock = document.getElementById('pwa-lock');
    if (lock) lock.parentNode.removeChild(lock);
  } else if (role === 'install' && inApp) {
    location.replace(base + START);
    return;
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(base + 'sw.js', { scope: base }).catch(function () {});
    });
  }
})();
