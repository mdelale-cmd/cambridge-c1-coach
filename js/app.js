/* C1 Coach — démarrage */
(function () {
  'use strict';
  window.__errs = [];
  window.addEventListener('error', function (e) { window.__errs.push(String(e.message || e) + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
  window.addEventListener('unhandledrejection', function (e) { window.__errs.push('promise: ' + String(e.reason)); });
  var C = window.C1, E = C.E, V = C.V;
  E.index(); E.load();
  V.buildTabs();
  var first = (location.hash || '').replace('#', '');
  V.setCurrent(first || 'today');
  V.refresh();
  window.addEventListener('hashchange', function () {
    if (document.body.classList.contains('running')) return;
    var t = (location.hash || '').replace('#', ''); V.setCurrent(t); V.refresh();
  });
  var day = U.today();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && U.today() !== day && !document.body.classList.contains('running')) { day = U.today(); V.refresh(); }
  });
  setTimeout(function () { try { V.welcome(); } catch (e) { window.__errs.push('welcome: ' + e); } }, 250);
  try {
    if ('serviceWorker' in navigator && (window.isSecureContext || location.protocol === 'https:')) {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    }
  } catch (e) { }
})();
