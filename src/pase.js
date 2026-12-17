// biblive.app/pase/#<token>: the family pass page (dailybible docs/codes.md 4.4, FR-COD-008). An
// operator issues a single-use link biblive.app/pase/<token>; GitHub Pages has no such file, so the
// 404 page (src/gift-link.js) moves the token into the fragment, which never reaches a server.
// Pass labels stay in the admin tools, so this page calls no API: it welcomes the person and
// "Activate my pass" opens dailybible://pass/<token>, where the app asks for sign-in and claims it.
// Without the app, the person installs it and pastes the link under Settings → "I have a gift link".
// The copy comes from src/i18n/{lang}.json (same words as the app's pass.* keys) through src/i18n.js.
(function () {
  var main = document.getElementById('main');
  var L = window.pageI18n;
  if (!main || !L) return;
  var d = main.dataset;
  var TOKEN = /^[A-Za-z0-9_-]{22}$/;
  var token = location.hash.slice(1);
  if (!TOKEN.test(token)) {
    var m = location.pathname.match(/\/pase\/([A-Za-z0-9_-]{22})\/?$/);
    token = m ? m[1] : '';
  }
  function $(id) { return document.getElementById(id); }
  function text(id, s) { var e = $(id); if (e) e.textContent = s; }
  function show(state) {
    var all = main.querySelectorAll('[data-state]');
    for (var i = 0; i < all.length; i++) all[i].hidden = all[i].getAttribute('data-state') !== state;
  }
  var desktop = false;
  var copied = false;
  L.onChange(function (C) {
    if (desktop) text('install-body', C.installDesktop);
    if (copied) text('copied', C.copied);
  });

  if (!token) { show('nolink'); return; }
  var link = d.origin + '/pase/' + token;
  var ua = navigator.userAgent || '';
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  function openApp(ev) {
    var install = $('install');
    if (!android && !ios) {
      ev.preventDefault();
      desktop = true;
      text('install-body', L.C.installDesktop);
      install.hidden = false;
      return;
    }
    if (android) return; // the intent:// href falls back to this page with ?i=1 when the app is missing
    setTimeout(function () { if (document.visibilityState === 'visible') install.hidden = false; }, 1600);
  }
  var button = $('activate');
  button.href = android
    ? 'intent://pass/' + token + '#Intent;scheme=' + d.scheme + ';package=' + d.android +
      ';S.browser_fallback_url=' + encodeURIComponent(d.origin + '/pase/?i=1#' + token) + ';end'
    : d.scheme + '://pass/' + token;
  button.addEventListener('click', openApp);
  $('copy').addEventListener('click', function () {
    var done = function () { copied = true; text('copied', L.C.copied); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function () { text('copied', link); });
    else text('copied', link);
  });
  text('link', link);
  show('pass');
  if (/[?&]i=1\b/.test(location.search)) $('install').hidden = false;
  if (location.hash.slice(1) !== token && history.replaceState) history.replaceState(null, '', '/pase/' + location.search + '#' + token);
})();
