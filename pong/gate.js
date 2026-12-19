// Works out whether this is Google Chrome, and whether we're running as the installed app.
(function () {
  var ua = navigator.userAgent;
  var isIOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  var brands = ((navigator.userAgentData && navigator.userAgentData.brands) || [])
    .map(function (b) { return b.brand; });

  var isChrome;
  if (isIOS) {
    // Chrome on iPhone/iPad uses Apple's engine; it marks itself with CriOS
    // (or injects __gCrWeb when the iPad asks for desktop sites).
    isChrome = /CriOS/.test(ua) || typeof window.__gCrWeb !== 'undefined';
  } else if (brands.length) {
    // Edge, Brave, Opera, Samsung etc. list their own brand instead of "Google Chrome".
    isChrome = brands.indexOf('Google Chrome') !== -1;
  } else {
    isChrome = /Chrome\/\d/.test(ua) &&
      !/Edg|OPR|SamsungBrowser|YaBrowser|Vivaldi|Brave|UCBrowser|Whale|DuckDuckGo/.test(ua);
  }

  var standalone = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay']
    .some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches; }) ||
    navigator.standalone === true;

  window.APP_ENV = {
    isIOS: isIOS,
    isAndroid: isAndroid,
    isChrome: isChrome,
    standalone: standalone,
    // The installed app on iPhone runs outside Chrome, so always let it through.
    allowed: isChrome || standalone
  };

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js');
    });
  }
})();
