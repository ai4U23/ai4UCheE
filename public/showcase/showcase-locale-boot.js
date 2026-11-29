(function syncHeroDisclosure() {
  var narrow = window.matchMedia('(max-width: 767px)').matches;
  document.querySelectorAll('details.hero-disclose').forEach(function (d) {
    if (narrow) d.removeAttribute('open');
    else d.setAttribute('open', '');
  });
})();
window.matchMedia('(max-width: 767px)').addEventListener('change', function () {
  var narrow = window.matchMedia('(max-width: 767px)').matches;
  document.querySelectorAll('details.hero-disclose').forEach(function (d) {
    if (narrow) d.removeAttribute('open');
    else d.setAttribute('open', '');
  });
});
(function initShowcaseLocale() {
  var q = new URLSearchParams(window.location.search);
  var ql = (q.get('lang') || q.get('locale') || '').toLowerCase();
  if (ql.indexOf('en') === 0) {
    setShowcaseLocale('en', true);
    return;
  }
  if (ql.indexOf('vi') === 0) {
    setShowcaseLocale('vi', true);
    return;
  }
  // Honor the locale persisted by this page (setShowcaseLocale) and /app (ai4uchee_locale),
  // mirroring the app's precedence: URL ?lang= > localStorage > en. Validated + persist=false
  // so the read-back never re-persists.
  try {
    var savedLocale = (localStorage.getItem('ai4uchee_locale') || '').toLowerCase();
    if (savedLocale === 'en' || savedLocale === 'vi') {
      setShowcaseLocale(savedLocale, false);
      return;
    }
  } catch (e) { /* ignore storage errors */ }
  if (document.documentElement.getAttribute('lang') === 'vi') {
    setShowcaseLocale('vi', false);
  }
})();
