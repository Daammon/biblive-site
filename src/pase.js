// biblive.app/pase/#<token>: the family pass page (dailybible docs/codes.md 4.4, FR-COD-008). An
// operator issues a single-use link biblive.app/pase/<token>; GitHub Pages has no such file, so the
// 404 page (src/gift-link.js) moves the token into the fragment, which never reaches a server.
// Pass labels stay in the admin tools, so this page calls no API: it welcomes the person and
// "Activate my pass" opens dailybible://pass/<token>, where the app asks for sign-in and claims it.
// Without the app, the person installs it and pastes the link under Settings → "I have a gift link".
(function () {
  var main = document.getElementById('main');
  if (!main) return;
  var d = main.dataset;
  var TOKEN = /^[A-Za-z0-9_-]{22}$/;
  var token = location.hash.slice(1);
  if (!TOKEN.test(token)) {
    var m = location.pathname.match(/\/pase\/([A-Za-z0-9_-]{22})\/?$/);
    token = m ? m[1] : '';
  }
  var lang = /^es\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || 'es') ? 'es' : 'en';
  // Same words as the app's "pass" screen (apps/mobile/src/core/i18n, key pass.*).
  var C = {
    es: {
      title: 'Pase familiar',
      body: 'Alguien que te quiere te regala Biblive gratis y para siempre.',
      what: 'Cada día, un pasaje de la Biblia para ver, escuchar o leer. Sin pagos y sin renovación.',
      activate: 'Activar mi pase',
      signInBody: 'Al activarlo, la app te pedirá iniciar sesión: el pase se guarda en tu cuenta, así lo conservas aunque cambies de teléfono.',
      once: 'El enlace sirve para una sola cuenta.',
      nolinkTitle: 'Abre el enlace completo',
      nolinkBody: 'Este enlace está incompleto. Vuelve al mensaje que recibiste y ábrelo entero.',
      installTitle: '¿Aún no tienes la app?',
      installBody: 'Instala Biblive, ve a Ajustes → «Tengo un enlace de regalo» y pega este enlace. No se te pedirá ningún pago.',
      installDesktop: 'Abre este enlace en tu móvil para activar el pase en la app.',
      copy: 'Copiar el enlace',
      copied: 'Enlace copiado',
      home: 'Conoce Biblive',
    },
    en: {
      title: 'Family pass',
      body: 'Someone who loves you has given you Biblive for free, with no end date.',
      what: 'Every day, a Bible passage to watch, listen to or read. No payment, nothing renews.',
      activate: 'Activate my pass',
      signInBody: 'When you activate it, the app will ask you to sign in: the pass is kept with your account, so it stays when you change phone.',
      once: 'The link works for one account only.',
      nolinkTitle: 'Open the full link',
      nolinkBody: 'This link is incomplete. Go back to the message you received and open all of it.',
      installTitle: "Don't have the app yet?",
      installBody: 'Install Biblive, go to Settings → "I have a gift link" and paste this link. You will not be asked to pay.',
      installDesktop: 'Open this link on your phone to activate the pass in the app.',
      copy: 'Copy the link',
      copied: 'Link copied',
      home: 'Discover Biblive',
    },
  }[lang];
  document.documentElement.lang = lang;
  function $(id) { return document.getElementById(id); }
  function text(id, s) { var e = $(id); if (e) e.textContent = s; }
  function show(state) {
    var all = main.querySelectorAll('[data-state]');
    for (var i = 0; i < all.length; i++) all[i].hidden = all[i].getAttribute('data-state') !== state;
  }
  var nodes = main.querySelectorAll('[data-t]');
  for (var n = 0; n < nodes.length; n++) nodes[n].textContent = C[nodes[n].getAttribute('data-t')] || nodes[n].textContent;

  if (!token) { show('nolink'); return; }
  var link = d.origin + '/pase/' + token;
  var ua = navigator.userAgent || '';
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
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
  var button = $('activate');
  button.href = android
    ? 'intent://pass/' + token + '#Intent;scheme=' + d.scheme + ';package=' + d.android +
      ';S.browser_fallback_url=' + encodeURIComponent(d.origin + '/pase/?i=1#' + token) + ';end'
    : d.scheme + '://pass/' + token;
  button.addEventListener('click', openApp);
  $('copy').addEventListener('click', function () {
    var done = function () { text('copied', C.copied); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function () { text('copied', link); });
    else text('copied', link);
  });
  text('link', link);
  show('pass');
  if (/[?&]i=1\b/.test(location.search)) $('install').hidden = false;
  if (location.hash.slice(1) !== token && history.replaceState) history.replaceState(null, '', '/pase/#' + token);
})();
