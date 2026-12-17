// Runs on the 404 page only. Gift links are biblive.app/regalo/<token>, family pass links
// biblive.app/pase/<token> (both set by the app's API) and creator code pages biblive.app/regala/<code>.
// GitHub Pages has no file there, so it serves 404.html. Move the token or code into the fragment of the
// real page before anything is drawn; the fragment never reaches a server again.
(function () {
  var m = location.pathname.match(/^\/(regalo|pase)\/([A-Za-z0-9_-]{22})\/?$/);
  if (m) return location.replace('/' + m[1] + '/' + location.search + '#' + m[2]);
  var c = location.pathname.match(/^\/regala\/([A-Za-z0-9]{3,20})\/?$/);
  if (c) location.replace('/regala/' + location.search + '#' + c[1].toLowerCase());
})();
