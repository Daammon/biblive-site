// biblive.app/get?src=<network>&ed=<edition>: the link in every social profile.
// A phone goes straight to its store once that store's link is set in src/site.json (data-ios /
// data-android on <main>). Android carries the Play install referrer (utm_*); iPhone and iPad carry
// an App Store campaign token (ct, at most 40 characters). Otherwise the page stays as it is.
// Editions that are not in Spanish see the English page.
(function () {
  var main = document.getElementById('main');
  if (!main) return;
  var q = new URLSearchParams(location.search);
  function clean(v, fallback) {
    v = String(v || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 24);
    return v || fallback;
  }
  var src = clean(q.get('src'), 'direct');
  var ed = clean(q.get('ed'), '');
  var ua = navigator.userAgent;
  var isIos = /\b(iPhone|iPad|iPod)\b/.test(ua) || (/\bMacintosh\b/.test(ua) && navigator.maxTouchPoints > 1);
  var isAndroid = /\bAndroid\b/.test(ua);
  var ios = main.getAttribute('data-ios');
  var android = main.getAttribute('data-android');
  function join(base, params) {
    return base + (base.indexOf('?') < 0 ? '?' : '&') + params;
  }
  var target = '';
  if (isAndroid && android) {
    var referrer = 'utm_source=' + src + '&utm_medium=social&utm_campaign=' + (ed || 'none');
    target = join(android, 'referrer=' + encodeURIComponent(referrer));
  } else if (isIos && ios) {
    target = join(ios, 'ct=' + encodeURIComponent((src + (ed ? '-' + ed : '')).slice(0, 40)) + '&mt=8');
  }
  if (target) {
    location.replace(target);
    return;
  }
  var spanish = ['es', 'ev', 'latam'];
  if (ed && document.documentElement.lang === 'es' && spanish.indexOf(ed) < 0) {
    location.replace('/en/get/' + location.search);
  }
})();
