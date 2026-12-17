// Language for the /regalo/ and /pase/ pages. The build inlines this page's copy for every app language
// (src/i18n/{lang}.json) as <script type="application/json" id="page-copy">, so no extra request is needed.
// Order: ?lang=xx, then the visitor's earlier choice in the switch, then the browser's ordered
// navigator.languages (fil counts as tl), then Spanish. It fills every [data-t] element with its key,
// [data-t-label] with an aria-label, [data-legal] links with the Spanish or English legal page, and
// tells the page script (pageI18n.onChange) so it can redraw what came from the API.
(function () {
  var el = document.getElementById('page-copy');
  if (!el) return;
  var ALL = JSON.parse(el.textContent);
  var listeners = [];
  var api = { lang: 'es', C: ALL.es };
  var STORE = 'biblive-lang';

  function base(tag) {
    var b = String(tag || '').toLowerCase().split(/[-_]/)[0];
    return b === 'fil' ? 'tl' : b;
  }
  function pick() {
    var q = /[?&]lang=([a-z]{2,3})\b/i.exec(location.search);
    if (q && ALL[base(q[1])]) return base(q[1]);
    try { var s = localStorage.getItem(STORE); if (s && ALL[s]) return s; } catch (e) { /* storage blocked */ }
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    for (var i = 0; i < list.length; i++) if (ALL[base(list[i])]) return base(list[i]);
    return 'es';
  }
  api.fill = function (s, v) {
    return String(s).replace(/\{(\w+)\}/g, function (_, k) { return v[k] == null ? '' : String(v[k]); });
  };
  // A YYYY-MM-DD day in the page language, from its own month names and order (no Intl: ht has no data).
  api.day = function (iso) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!p) return iso || '';
    var C = api.C;
    var d = Number(p[3]);
    return api.fill(C.date, { day: d === 1 ? C.dayOne : String(d), month: C.months[Number(p[2]) - 1], year: p[1] });
  };
  api.onChange = function (f) { listeners.push(f); };
  api.set = function (lang, remember) {
    var C = ALL[lang];
    api.lang = lang;
    api.C = C;
    document.documentElement.lang = C.locale;
    document.title = C.pageTitle;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', C.description);
    var i, n;
    n = document.querySelectorAll('[data-t]');
    for (i = 0; i < n.length; i++) if (typeof C[n[i].getAttribute('data-t')] === 'string') n[i].textContent = C[n[i].getAttribute('data-t')];
    n = document.querySelectorAll('[data-t-label]');
    for (i = 0; i < n.length; i++) n[i].setAttribute('aria-label', C[n[i].getAttribute('data-t-label')] || '');
    n = document.querySelectorAll('[data-legal]');
    for (i = 0; i < n.length; i++) n[i].href = n[i].getAttribute(lang === 'es' ? 'data-es' : 'data-en');
    if (sel) sel.value = lang;
    if (remember) try { localStorage.setItem(STORE, lang); } catch (e) { /* storage blocked */ }
    for (i = 0; i < listeners.length; i++) listeners[i](C);
  };

  var sel = document.getElementById('lang');
  if (sel) {
    sel.addEventListener('change', function () { if (ALL[sel.value]) api.set(sel.value, true); });
    sel.parentNode.hidden = false;
  }
  window.pageI18n = api;
  api.set(pick(), false);
})();
