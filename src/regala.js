// biblive.app/regala/#<code>: one creator's code (dailybible docs/creator-portal.md). The creator shares
// biblive.app/regala/<code>; GitHub Pages has no file there, so the 404 page (src/gift-link.js) moves the
// code into the fragment. This page reads the creator's public name from the app's API
// (GET /v1/creators/{code}, active creators only) and offers the code. Followers are credited only when
// they enter the code in the app, so the page shows and copies it; "Use the code in the app" opens the
// app's code screen with the code filled in (dailybible://code?code=…), which still asks them to apply it.
(function () {
  var main = document.getElementById('main');
  var L = window.pageI18n;
  if (!main || !L) return;
  var d = main.dataset;
  var CODE = /^[a-z0-9]{3,20}$/;
  var code = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase();
  if (!CODE.test(code)) {
    var m = location.pathname.match(/\/regala\/([A-Za-z0-9]{3,20})\/?$/);
    code = m ? m[1].toLowerCase() : '';
  }
  function $(id) { return document.getElementById(id); }
  function text(id, s) { var e = $(id); if (e) e.textContent = s; }
  function show(state) {
    var all = main.querySelectorAll('[data-state]');
    for (var i = 0; i < all.length; i++) all[i].hidden = all[i].getAttribute('data-state') !== state;
  }
  var creator = null;
  var copied = false;
  function draw(C) {
    if (!creator) return;
    text('rec', L.fill(C.recommends, { name: creator.name }));
    text('disclosure', L.fill(C.disclosure, { name: creator.name }));
    if (copied) text('codecopied', C.codeCopied);
  }
  L.onChange(draw);

  if (!code) { show('nolink'); return; }
  var ua = navigator.userAgent || '';
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var q = 'code?code=' + encodeURIComponent(code);
  var open = $('open');
  open.href = android
    ? 'intent://' + q + '#Intent;scheme=' + d.scheme + ';package=' + d.android +
      ';S.browser_fallback_url=' + encodeURIComponent(d.origin + '/regala/?i=1#' + code) + ';end'
    : d.scheme + '://' + q;
  open.addEventListener('click', function (ev) {
    var install = $('install');
    if (!android && !ios) { ev.preventDefault(); install.hidden = false; return; }
    if (android) return; // the intent:// href falls back to this page with ?i=1 when the app is missing
    setTimeout(function () { if (document.visibilityState === 'visible') install.hidden = false; }, 1600);
  });
  if (/[?&]i=1\b/.test(location.search)) $('install').hidden = false;
  $('copycode').addEventListener('click', function () {
    var done = function () { copied = true; text('codecopied', L.C.codeCopied); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code.toUpperCase()).then(done, function () { text('codecopied', code.toUpperCase()); });
    else text('codecopied', code.toUpperCase());
  });

  fetch(d.api + '/v1/creators/' + encodeURIComponent(code), { credentials: 'omit', headers: { accept: 'application/json' } })
    .then(function (r) {
      if (r.status === 404) { show('gone'); return null; }
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    })
    .then(function (c) {
      if (!c) return;
      creator = { name: String(c.name || c.code), picture: typeof c.picture === 'string' && /^https:\/\//.test(c.picture) ? c.picture : '' };
      text('code', String(c.code || code).toUpperCase());
      if (creator.picture) { var img = $('pic'); img.src = creator.picture; img.hidden = false; }
      draw(L.C);
      show('code');
    })
    .catch(function () {
      text('code', code.toUpperCase());
      show('offline');
    });
})();
