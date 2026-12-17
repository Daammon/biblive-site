// biblive.app/regalo/#<token>: the gift opening page (dailybible docs/gifts-and-creators.md 4.2,
// FR-GFT-005). Gift links are biblive.app/regalo/<token>; GitHub Pages has no such file, so the
// 404 page (src/gift-link.js) moves the token into the fragment, which never reaches a server.
// The page reads GET /v1/gifts/claim/<token> (public, CORS limited to this site) and shows the
// waiting state, the opened gift or "no longer available". The claim itself happens in the app:
// "Open my gift" opens dailybible://gift/<token>; without the app, the person installs it and
// pastes the link under Settings → "I have a gift link". Every value from the API is set as text.
(function () {
  var main = document.getElementById('main');
  if (!main) return;
  var d = main.dataset;
  var TOKEN = /^[A-Za-z0-9_-]{22}$/;
  var token = location.hash.slice(1);
  if (!TOKEN.test(token)) {
    var m = location.pathname.match(/\/regalo\/([A-Za-z0-9_-]{22})\/?$/);
    token = m ? m[1] : '';
  }
  var lang = /^es\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || 'es') ? 'es' : 'en';
  var C = {
    es: {
      loading: 'Abriendo tu regalo…',
      waitingTitle: '{giver} tiene un regalo para {name}',
      waitingBody: 'Se abre el {date}.',
      forYou: '{name}, esto es para ti',
      tapStar: 'Toca la estrella para abrir tu regalo',
      starLabel: 'Abrir el regalo',
      signed: '— {name}',
      fromGiver: 'Un regalo de {name}',
      yearBody: 'Un año de pasajes diarios de la Biblia: película, audio o texto. Sin pagos y sin renovación.',
      claim: 'Abrir mi regalo en la app',
      claimed: 'Este regalo ya se ha abierto. Lo encontrarás en la app, en Ajustes.',
      unavailable: 'Este regalo ya no está disponible.',
      unavailableBody: 'Puede que se haya cancelado o que haya pasado el plazo para abrirlo. Si crees que es un error, pregunta a quien te lo regaló.',
      nolinkTitle: 'Abre el enlace completo',
      nolinkBody: 'Este enlace está incompleto. Vuelve al mensaje que recibiste y ábrelo entero.',
      offlineTitle: 'Tienes un regalo de Biblive',
      offlineBody: 'No hemos podido cargarlo ahora mismo. Puedes abrirlo directamente en la app.',
      installTitle: '¿Aún no tienes la app?',
      installBody: 'Instala Biblive, ve a Ajustes → «Tengo un enlace de regalo» y pega este enlace. No se te pedirá ningún pago.',
      installDesktop: 'Abre este enlace en tu móvil para recibir el regalo en la app.',
      copy: 'Copiar el enlace',
      copied: 'Enlace copiado',
      home: 'Conoce Biblive',
      verses: { 'MAT.1.21': 'Mateo 1, 21', 'MAT.1.23': 'Mateo 1, 23', 'LUK.2.11': 'Lucas 2, 11', 'LUK.2.14': 'Lucas 2, 14', 'JHN.1.14': 'Juan 1, 14' },
    },
    en: {
      loading: 'Opening your gift…',
      waitingTitle: '{giver} has a gift for {name}',
      waitingBody: 'It opens on {date}.',
      forYou: '{name}, this is for you',
      tapStar: 'Tap the star to open your gift',
      starLabel: 'Open the gift',
      signed: '— {name}',
      fromGiver: 'A gift from {name}',
      yearBody: 'A year of daily Bible passages: film, audio or text. No payment, nothing renews.',
      claim: 'Open my gift in the app',
      claimed: 'This gift has already been opened. You will find it in the app, under Settings.',
      unavailable: 'This gift is no longer available.',
      unavailableBody: 'It may have been cancelled, or the time to open it has passed. If you think this is a mistake, ask the person who gave it to you.',
      nolinkTitle: 'Open the full link',
      nolinkBody: 'This link is incomplete. Go back to the message you received and open all of it.',
      offlineTitle: 'You have a gift from Biblive',
      offlineBody: "We couldn't load it just now. You can open it directly in the app.",
      installTitle: "Don't have the app yet?",
      installBody: 'Install Biblive, go to Settings → "I have a gift link" and paste this link. You will not be asked to pay.',
      installDesktop: 'Open this link on your phone to receive the gift in the app.',
      copy: 'Copy the link',
      copied: 'Link copied',
      home: 'Discover Biblive',
      verses: { 'MAT.1.21': 'Matthew 1:21', 'MAT.1.23': 'Matthew 1:23', 'LUK.2.11': 'Luke 2:11', 'LUK.2.14': 'Luke 2:14', 'JHN.1.14': 'John 1:14' },
    },
  }[lang];
  document.documentElement.lang = lang;

  function $(id) { return document.getElementById(id); }
  function fill(s, v) { return s.replace(/\{(\w+)\}/g, function (_, k) { return v[k] == null ? '' : String(v[k]); }); }
  function text(id, s) { var e = $(id); if (e) e.textContent = s; }
  function show(state) {
    var all = main.querySelectorAll('[data-state]');
    for (var i = 0; i < all.length; i++) all[i].hidden = all[i].getAttribute('data-state') !== state;
  }
  function day(iso) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!p) return iso || '';
    var date = new Date(Number(p[1]), Number(p[2]) - 1, Number(p[3]));
    try {
      return new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
    } catch (e) { return iso; }
  }
  var nodes = main.querySelectorAll('[data-t]');
  for (var n = 0; n < nodes.length; n++) nodes[n].textContent = C[nodes[n].getAttribute('data-t')] || nodes[n].textContent;
  var star = $('star');
  if (star) star.setAttribute('aria-label', C.starLabel);

  var link = d.origin + '/regalo/' + token;
  var ua = navigator.userAgent || '';
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var deep = d.scheme + '://gift/' + token;
  function openApp(ev) {
    var install = $('install');
    if (!android && !ios) {
      ev.preventDefault();
      text('install-body', C.installDesktop);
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
    var done = function () { text('copied', C.copied); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function () { text('copied', link); });
    else text('copied', link);
  });
  text('link', link);

  if (!token) { show('nolink'); return; }
  if (/[?&]i=1\b/.test(location.search)) $('install').hidden = false;
  if (location.hash.slice(1) !== token && history.replaceState) history.replaceState(null, '', '/regalo/#' + token);

  fetch(d.api + '/v1/gifts/claim/' + token, { credentials: 'omit', cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(function (g) {
      if (g.status === 'waiting') {
        text('w-title', fill(C.waitingTitle, { giver: g.giverName, name: g.recipientName }));
        text('w-body', fill(C.waitingBody, { date: day(g.openOn) }));
        show('waiting');
      } else if (g.status === 'open') {
        text('o-title', fill(C.forYou, { name: g.recipientName }));
        text('ded', g.dedication || '');
        text('signed', fill(C.signed, { name: g.giverName }));
        text('verse', C.verses[g.verse] || '');
        text('from', fill(C.fromGiver, { name: g.giverName }));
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
