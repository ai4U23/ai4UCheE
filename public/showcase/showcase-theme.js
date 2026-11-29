var themes = ['light', 'dark', 'system'];
var themeIdx = 0;
function getActiveShowcaseLocale() {
  return document.documentElement.getAttribute('data-locale') === 'vi' ? 'vi' : 'en';
}
function updateThemeBtnLabel() {
  var next = themes[themeIdx];
  var l = getActiveShowcaseLocale();
  var icons = l === 'vi'
    ? { light: 'Giao diện: Sáng', dark: 'Giao diện: Tối', system: 'Giao diện: Hệ thống' }
    : { light: 'Theme: Light', dark: 'Theme: Dark', system: 'Theme: System' };
  var btn = document.getElementById('theme-toggle-btn');
  if (btn) btn.textContent = icons[next];
}
function cycleTheme() {
  themeIdx = (themeIdx + 1) % themes.length;
  var next = themes[themeIdx];
  document.documentElement.setAttribute('data-theme', next);
  updateThemeBtnLabel();
  var diag = document.querySelector('.ak-diagram-root');
  if (diag) diag.setAttribute('data-theme', next === 'dark' ? 'dark' : 'light');
}
function seekGuideVideo(sec, label, btnEl) {
  var v = document.getElementById('guide-video-el');
  if (v) {
    v.currentTime = sec;
    v.play().catch(function(){});
  }
  var status = document.getElementById('video-status-label');
  var stEl = btnEl ? btnEl.querySelector('strong') : null;
  if (status) status.textContent = '▶ ' + (stEl ? stEl.textContent : label);
  document.querySelectorAll('.chapter-btn').forEach(function(b) { b.classList.remove('active'); });
  if (btnEl) btnEl.classList.add('active');
}
