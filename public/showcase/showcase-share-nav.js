(function () {
  var COPY = {
    en: {
      share: 'Share / AI', copyMd: 'Copy Page (Markdown)', viewMd: 'View as Markdown',
      copyUrl: 'Copy Canonical URL', chatgpt: 'Open in ChatGPT', claude: 'Open in Claude',
      perplexity: 'Open in Perplexity', toastMd: 'Copied Markdown', toastUrl: 'Copied URL',
      menu: 'Menu', path: '5-Step Learning Path', zones: '3-Zone Studio',
      menuLabel: 'Page Markdown and AI actions'
    },
    vi: {
      share: 'Chia sẻ', copyMd: 'Sao chép trang (Markdown)', viewMd: 'Xem dạng Markdown',
      copyUrl: 'Sao chép URL chuẩn', chatgpt: 'Mở trong ChatGPT', claude: 'Mở trong Claude',
      perplexity: 'Mở trong Perplexity', toastMd: 'Đã chép Markdown', toastUrl: 'Đã chép URL',
      menu: 'Mục lục', path: 'Lộ trình Học tập 5 Bước', zones: 'Kiến trúc Studio 3 Vùng',
      menuLabel: 'Markdown trang và thao tác AI'
    }
  };
  var toggle = document.getElementById('ax-share-toggle');
  var menu = document.getElementById('ax-share-menu');
  var toast = document.querySelector('[data-testid="ax-share-toast"]');
  var drawer = document.getElementById('showcase-nav-drawer');
  var menuBtn = document.getElementById('showcase-menu-toggle');
  var toastTimer = 0;

  function loc() {
    return document.documentElement.getAttribute('data-locale') === 'vi' ? 'vi' : 'en';
  }
  function t() { return COPY[loc()]; }
  function origin() { return window.location.origin || 'https://chemeng.ai4u.now'; }
  function mdUrl() { return origin() + '/index.md'; }
  function pageUrl() { return origin() + '/'; }
  function items() { return Array.prototype.slice.call(menu.querySelectorAll('[role="menuitem"]')); }

  function announce(msg) {
    if (!toast) return;
    toast.textContent = msg;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.textContent = ''; }, 2600);
  }

  function applyLabels() {
    var c = t();
    var open = toggle && toggle.getAttribute('aria-expanded') === 'true';
    if (toggle) toggle.textContent = c.share + (open ? ' ▴' : ' ▾');
    var map = {
      'ax-copy-markdown-btn': c.copyMd,
      'ax-view-markdown-link': c.viewMd,
      'ax-copy-url-btn': c.copyUrl,
      'ax-open-chatgpt-link': c.chatgpt,
      'ax-open-claude-link': c.claude,
      'ax-open-perplexity-link': c.perplexity
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = map[id];
    });
    if (menu) menu.setAttribute('aria-label', c.menuLabel);
    if (menuBtn) menuBtn.textContent = c.menu;
    var path = document.getElementById('hero-path-summary');
    var zones = document.getElementById('hero-zones-summary');
    if (path) path.textContent = c.path;
    if (zones) zones.textContent = c.zones;
    var prompt = encodeURIComponent('Read ' + mdUrl() + " (ai4UCheE — ChemEng's Intelligent Workbench). Help me analyze this chemical engineering problem with explicit psig/psia and Fanning/Darcy (f_D = 4·f_F) guardrails.");
    var gpt = document.getElementById('ax-open-chatgpt-link');
    var claude = document.getElementById('ax-open-claude-link');
    var pplx = document.getElementById('ax-open-perplexity-link');
    if (gpt) gpt.href = 'https://chatgpt.com/?hints=search&prompt=' + prompt;
    if (claude) claude.href = 'https://claude.ai/new?q=' + prompt;
    if (pplx) pplx.href = 'https://www.perplexity.ai/search?q=' + prompt;
  }

  function setShare(open) {
    if (!menu || !toggle) return;
    if (open) menu.removeAttribute('hidden');
    else menu.setAttribute('hidden', '');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    applyLabels();
    if (open) {
      var first = items()[0];
      if (first) first.focus();
    }
  }

  function setDrawer(open) {
    if (!drawer || !menuBtn) return;
    drawer.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      var first = drawer.querySelector('a, button');
      if (first) first.focus();
    }
  }

  function copyMarkdown() {
    var c = t();
    var fallback = [
      "# ai4UCheE — ChemEng's Intelligent Workbench",
      'Canonical URL: ' + pageUrl(),
      'Markdown Twin: ' + mdUrl(),
      'Summary: Undergraduate chemical engineering studio connecting plant symptoms, governing equations, and interactive SVG diagrams.'
    ].join('\n');
    function done() { announce(c.toastMd); }
    try {
      if (navigator.clipboard && navigator.clipboard.write && typeof ClipboardItem !== 'undefined') {
        var textPromise = fetch('/index.md').then(function (r) {
          return r.ok ? r.text() : fallback;
        }).catch(function () { return fallback; }).then(function (md) {
          return new Blob([fallback + '\n\n---\n\n' + md], { type: 'text/plain' });
        });
        navigator.clipboard.write([new ClipboardItem({ 'text/plain': textPromise })]).then(done, function () {
          if (navigator.clipboard.writeText) navigator.clipboard.writeText(fallback).then(done, done);
          else done();
        });
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fallback).then(done, done);
        return;
      }
    } catch (err) { /* non-secure or headless context */ }
    done();
  }

  function copyUrl() {
    var url = pageUrl();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).catch(function () {});
    } catch (err) { /* ignore */ }
    announce(t().toastUrl);
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      if (open) setDrawer(false);
      setShare(open);
    });
    toggle.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && toggle.getAttribute('aria-expanded') !== 'true') {
        e.preventDefault();
        setDrawer(false);
        setShare(true);
      } else if (e.key === 'Escape') {
        setShare(false);
        toggle.focus();
      }
    });
  }
  var copyBtn = document.getElementById('ax-copy-markdown-btn');
  var urlBtn = document.getElementById('ax-copy-url-btn');
  if (copyBtn) copyBtn.addEventListener('click', copyMarkdown);
  if (urlBtn) urlBtn.addEventListener('click', copyUrl);
  if (menu) {
    menu.addEventListener('keydown', function (e) {
      var list = items();
      var i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setShare(false); if (toggle) toggle.focus(); }
    });
    menu.querySelectorAll('a[role="menuitem"]').forEach(function (a) {
      a.addEventListener('click', function () { setShare(false); });
    });
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = menuBtn.getAttribute('aria-expanded') !== 'true';
      if (open) setShare(false);
      setDrawer(open);
    });
    menuBtn.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { setDrawer(false); menuBtn.focus(); }
    });
  }
  if (drawer) {
    drawer.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function () { setDrawer(false); });
    });
    drawer.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setDrawer(false); if (menuBtn) menuBtn.focus(); }
    });
  }
  document.addEventListener('click', function (e) {
    var shareWrap = document.querySelector('.ax-share-wrap');
    if (shareWrap && !shareWrap.contains(e.target)) setShare(false);
    var header = document.querySelector('.showcase-masthead');
    if (header && !header.contains(e.target)) setDrawer(false);
  });
  document.addEventListener('showcase-locale', applyLabels);
  applyLabels();
})();
