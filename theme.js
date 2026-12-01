// theme.js: applies a saved light/dark choice before the page paints (loaded in <head>, not deferred).
// With no saved choice the page follows the device setting (prefers-color-scheme).
(function () {
  try {
    var t = localStorage.getItem('evolve-theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch (e) { /* storage blocked: follow the device setting */ }
})();
