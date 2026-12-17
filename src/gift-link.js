// Runs on the 404 page only. Gift links are biblive.app/regalo/<token> and family pass links
// biblive.app/pase/<token> (both set by the app's API), and
// GitHub Pages has no file there, so it serves 404.html. Move the token into the fragment of the
// real page before anything is drawn; the fragment never reaches a server again.
(function () {
  var m = location.pathname.match(/^\/(regalo|pase)\/([A-Za-z0-9_-]{22})\/?$/);
  if (m) location.replace('/' + m[1] + '/' + location.search + '#' + m[2]);
})();
