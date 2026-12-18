// biblive.app/regalo/#<token>: the gift opening page (dailybible docs/gifts-and-creators.md 4.2,
// FR-GFT-005). Gift links are biblive.app/regalo/<token>; GitHub Pages has no such file, so the
// 404 page (src/gift-link.js) moves the token into the fragment, which never reaches a server.
// The page reads GET /v1/gifts/claim/<token> (public, CORS limited to this site) and shows the
// waiting state, the opened gift or "no longer available". The claim itself happens in the app:
// "Open my gift" opens dailybible://gift/<token>; without the app, the person installs it and
// pastes the link under Settings → "I have a gift link". Every value from the API is set as text.
// The copy comes from src/i18n/{lang}.json through src/i18n.js (window.pageI18n), loaded first.
(function () {
  var main = document.getElementById('main');
  var L = window.pageI18n;
  if (!main || !L) return;
  var d = main.dataset;
  var TOKEN = /^[A-Za-z0-9_-]{22}$/;
  var token = location.hash.slice(1);
  if (!TOKEN.test(token)) {
    var m = location.pathname.match(/\/regalo\/([A-Za-z0-9_-]{22})\/?$/);
    token = m ? m[1] : '';
  }

  function $(id) { return document.getElementById(id); }
  function text(id, s) { var e = $(id); if (e) e.textContent = s; }
  function show(state) {
    var all = main.querySelectorAll('[data-state]');
    for (var i = 0; i < all.length; i++) all[i].hidden = all[i].getAttribute('data-state') !== state;
  }
  var gift = null; // the API answer, kept so a language change can redraw it
  var desktop = false; // "open this link on your phone" replaced the install steps
  var copied = false;
  function render(C) {
    if (desktop) text('install-body', C.installDesktop);
    if (copied) text('copied', C.copied);
    if (!gift) return;
    if (gift.status === 'waiting') {
      text('w-title', L.fill(C.waitingTitle, { giver: gift.giverName, name: gift.recipientName }));
      text('w-body', L.fill(C.waitingBody, { date: L.day(gift.openOn) }));
    } else if (gift.status === 'open') {
      text('o-title', L.fill(C.forYou, { name: gift.recipientName }));
      text('signed', L.fill(C.signed, { name: gift.giverName }));
      text('verse', C.verses[gift.verse] || '');
      text('from', L.fill(C.fromGiver, { name: gift.giverName }));
      if (gift.greeting) {
        // FR-CRE-007: labelled with the creator's name, never as part of the Bible film.
        text('g-from', L.fill(C.greetingFrom, { name: gift.greeting.name }));
        text('g-note', L.fill(C.greetingNotFilm, { name: gift.greeting.name }));
        $('g-video').setAttribute('aria-label', L.fill(C.greetingFrom, { name: gift.greeting.name }));
      }
    }
  }
  L.onChange(render);

  var star = $('star');
  var link = d.origin + '/regalo/' + token;
  var ua = navigator.userAgent || '';
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var deep = d.scheme + '://gift/' + token;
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
  var buttons = main.querySelectorAll('.claim');
  for (var b = 0; b < buttons.length; b++) {
    buttons[b].href = android
      ? 'intent://gift/' + token + '#Intent;scheme=' + d.scheme + ';package=' + d.android +
        ';S.browser_fallback_url=' + encodeURIComponent(d.origin + '/regalo/?i=1#' + token) + ';end'
      : deep;
    buttons[b].addEventListener('click', openApp);
  }
  var copy = $('copy');
  if (copy) copy.addEventListener('click', function () {
    var done = function () { copied = true; text('copied', L.C.copied); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function () { text('copied', link); });
    else text('copied', link);
  });
  text('link', link);

  if (!token) { show('nolink'); return; }
  if (/[?&]i=1\b/.test(location.search)) $('install').hidden = false;
  if (location.hash.slice(1) !== token && history.replaceState) history.replaceState(null, '', '/regalo/' + location.search + '#' + token);

  fetch(d.api + '/v1/gifts/claim/' + token, { credentials: 'omit', cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(function (g) {
      if (g.status === 'waiting' || g.status === 'open') {
        gift = g;
        render(L.C);
      }
      if (g.status === 'waiting') {
        show('waiting');
      } else if (g.status === 'open') {
        text('ded', g.dedication || '');
        var gr = g.greeting;
        if (gr && /^https:\/\//.test(gr.url)) {
          var v = $('g-video');
          // The clip loads only when played; a link that fails (expired, offline) hides it.
          v.addEventListener('error', function () { $('greeting').hidden = true; });
          if (gr.poster && /^https:\/\//.test(gr.poster)) v.poster = gr.poster;
          v.src = gr.url;
          $('greeting').hidden = false;
        }
        $('claimed').hidden = !g.claimed;
        show('open');
        star.addEventListener('click', function () {
          star.disabled = true;
          main.classList.add('revealed');
          $('reveal').hidden = false;
          $('tap').hidden = true;
          $('reveal').focus();
        });
      } else {
        show('gone');
      }
    })
    .catch(function () { show('offline'); });
})();
