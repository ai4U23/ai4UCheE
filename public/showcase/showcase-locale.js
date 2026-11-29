function setShowcaseLocale(loc, persistStorage) {
  var l = loc === 'vi' ? 'vi' : 'en';
  var anchorTarget = null;
  if (persistStorage !== false && typeof window !== 'undefined') {
    if (window.location.hash && window.location.hash.length > 1) {
      anchorTarget = document.querySelector(window.location.hash);
    }
    if (!anchorTarget && window.scrollY > 120) {
      var secs = document.querySelectorAll('.showcase-section');
      for (var si = 0; si < secs.length; si++) {
        var rect = secs[si].getBoundingClientRect();
        if (rect.top <= 160 && rect.bottom > 160) {
          anchorTarget = secs[si];
          break;
        }
      }
    }
  }
  document.documentElement.setAttribute('lang', l);
  document.documentElement.setAttribute('data-locale', l);
  if (persistStorage !== false) {
    try { localStorage.setItem('ai4uchee_locale', l); } catch (e) {}
  }
  document.title = l === 'vi'
    ? 'ai4UCheE — Hiểu Rõ Các Học Phần Cốt Lõi Đằng Sau Sự Cố Nhà Máy Thực Tế | Bàn Làm Việc Kỹ Thuật Hóa Học'
    : 'ai4UCheE — Understand the Core Subjects Behind Real Plant Problems | Undergraduate ChE Workbench';
  var descMeta = document.querySelector('meta[name="description"]');
  if (descMeta) {
    descMeta.setAttribute('content', l === 'vi'
      ? 'Thực hành Kỹ thuật Hóa học đại học (Nhiệt động học Năm 2, Cơ học Lưu chất, Quá trình Tách, Kỹ thuật Phản ứng và Thiết kế Quá trình) bằng cách kết nối sự cố nhà máy tổng hợp sát thực tế với phương trình giáo trình và giản đồ tương tác.'
      : 'Practice undergraduate chemical engineering (Year 2 Thermodynamics, Fluid Mechanics, Separations, Reaction Engineering, and Process Design) by connecting real plant problems to governing equations and interactive diagrams.');
  }
  var ogLocaleMeta = document.querySelector('meta[property="og:locale"]');
  if (ogLocaleMeta) {
    ogLocaleMeta.setAttribute('content', l === 'vi' ? 'vi_VN' : 'en_US');
  }
  var enBtn = document.getElementById('locale-en');
  var viBtn = document.getElementById('locale-vi');
  if (enBtn) enBtn.classList.toggle('active', l === 'en');
  if (viBtn) viBtn.classList.toggle('active', l === 'vi');
  var c = SHOWCASE_COPY[l];
  var h1El = document.querySelector('.brand-cluster h1');
  if (h1El) h1El.textContent = c.h1;
  var subEl = document.querySelector('.brand-cluster small');
  if (subEl) subEl.textContent = c.sub;
  updateThemeBtnLabel();
  var navAs = document.querySelectorAll('nav[aria-label="Showcase Sections"] a');
  c.nav.forEach(function(txt, i) { if (navAs[i]) navAs[i].textContent = txt; });
  var launchBtn = document.getElementById('launch-wb-masthead-btn');
  if (launchBtn) launchBtn.textContent = c.launch;
  var eyes = document.querySelectorAll('.eyebrow-pill');
  c.eyebrows.forEach(function(txt, i) { if (eyes[i]) eyes[i].textContent = txt; });
  var titles = document.querySelectorAll('.section-title');
  c.titles.forEach(function(txt, i) { if (titles[i]) titles[i].textContent = txt; });
  var leads = document.querySelectorAll('.section-lead');
  c.leads.forEach(function(html, i) { if (leads[i]) leads[i].innerHTML = html; });
  var fiveStepEl = document.querySelector('[data-testid="five-step-story-bridge"]');
  if (fiveStepEl && c.fiveStepBridgeHtml) fiveStepEl.innerHTML = c.fiveStepBridgeHtml;
  var courseMapEl = document.querySelector('[data-testid="course-sequence-map"]');
  if (courseMapEl && c.courseSequenceMapHtml) courseMapEl.innerHTML = c.courseSequenceMapHtml;
  var trSummaryEl = document.querySelector('[data-testid="showcase-video-transcript"] > summary');
  if (trSummaryEl && c.transcriptSummary) trSummaryEl.textContent = c.transcriptSummary;
  var trLis = document.querySelectorAll('[data-testid="showcase-video-transcript"] ol li');
  if (c.transcriptItems) {
    c.transcriptItems.forEach(function(html, i) { if (trLis[i]) trLis[i].innerHTML = html; });
  }
  var vidEl = document.getElementById('guide-video-el');
  if (vidEl) {
    vidEl.setAttribute('aria-label', l === 'vi'
      ? 'Video tổng quan 15 giây về bàn làm việc kỹ thuật hóa học có phụ đề Việt/Anh'
      : '15-second chemical engineering workbench overview video with English and Vietnamese captions');
    var tracks = vidEl.querySelectorAll('track');
    tracks.forEach(function(tr) {
      var srclang = tr.getAttribute('srclang');
      if (srclang === l) tr.setAttribute('default', '');
      else tr.removeAttribute('default');
    });
    if (vidEl.textTracks && vidEl.textTracks.length) {
      for (var ti = 0; ti < vidEl.textTracks.length; ti++) {
        var tt = vidEl.textTracks[ti];
        if (tt.language === l) tt.mode = 'showing';
        else if (tt.mode === 'showing') tt.mode = 'disabled';
      }
    }
  }
  var badges = document.querySelectorAll('.mono-badge');
  c.monoBadges.forEach(function(txt, i) { if (badges[i]) badges[i].textContent = txt; });
  var heroLis = document.querySelectorAll('#hero .card-navy ul li');
  c.heroZones.forEach(function(html, i) { if (heroLis[i]) heroLis[i].innerHTML = html; });
  var heroBooks = document.querySelectorAll('#hero .grid-6 .stage-pill');
  c.heroBooks.forEach(function(html, i) { if (heroBooks[i]) heroBooks[i].innerHTML = html; });
  var heroCards = document.querySelectorAll('#hero .card');
  if (heroCards[1] && heroCards[1].lastElementChild) {
    heroCards[1].lastElementChild.textContent = c.heroDofLine;
  }
  var vidStatus = document.getElementById('video-status-label');
  if (vidStatus) vidStatus.textContent = c.videoDefaultLabel;
  var h3s = document.querySelectorAll('.card h3');
  c.cardH3.forEach(function(txt, i) { if (h3s[i]) h3s[i].textContent = txt; });
  var chBtns = document.querySelectorAll('.chapter-btn');
  c.chapters.forEach(function(pair, i) {
    if (chBtns[i]) {
      var st = chBtns[i].querySelector('strong');
      var dv = chBtns[i].querySelector('div');
      if (st) st.textContent = pair[0];
      if (dv) dv.textContent = pair[1];
    }
  });
  var labPs = document.querySelectorAll('#six-books-labs .card p');
  c.labDescs.forEach(function(html, i) { if (labPs[i]) labPs[i].innerHTML = html; });
  var labAs = document.querySelectorAll('#six-books-labs .card a.ctrl-btn:not([href*="mission="]):not([href*="problem="])');
  labAs.forEach(function(a, i) { a.textContent = i === 5 ? c.openChartsBtn : c.openLabBtn; });
  var caseAs = document.querySelectorAll('#six-books-labs .card a.ctrl-btn[href*="mission="], #six-books-labs .card a.ctrl-btn[href*="problem="]');
  caseAs.forEach(function(a) { a.textContent = l === 'vi' ? 'Ca Nhà máy →' : 'Plant Case →'; });
  var tierPills = document.querySelectorAll('#problem-solving .card:not(.card-navy) .stage-pill');
  c.tiers.forEach(function(html, i) { if (tierPills[i]) tierPills[i].innerHTML = html; });
  var probCard1 = document.querySelector('#problem-solving .card:not(.card-navy)');
  if (probCard1 && probCard1.lastElementChild) probCard1.lastElementChild.textContent = c.problemCard1Footer;
  var foglerLis = document.querySelectorAll('#problem-solving .card-navy ol li');
  c.foglerList.forEach(function(html, i) { if (foglerLis[i]) foglerLis[i].innerHTML = html; });
  var foglerPill = document.querySelector('#problem-solving .card-navy .stage-pill');
  if (foglerPill) foglerPill.textContent = c.foglerFooterPill;
  var wbStagePills = document.querySelectorAll('#whitebox-copilot .grid-3 .card .stage-pill');
  if (c.whiteboxStagePills) {
    c.whiteboxStagePills.forEach(function(html, i) { if (wbStagePills[i]) wbStagePills[i].innerHTML = html; });
  }
  var wbPs = document.querySelectorAll('#whitebox-copilot .grid-3 .card p');
  c.whiteboxDescs.forEach(function(html, i) { if (wbPs[i]) wbPs[i].innerHTML = html; });
  var calcCard1P = document.querySelector('#calc-sheet-cta .card:not(.card-navy) p');
  if (calcCard1P) calcCard1P.innerHTML = c.calcIntro;
  var calcLis = document.querySelectorAll('#calc-sheet-cta .card:not(.card-navy) ul li');
  c.calcBullets.forEach(function(html, i) { if (calcLis[i]) calcLis[i].innerHTML = html; });
  var calcPillEl = document.querySelector('#calc-sheet-cta .card:not(.card-navy) .stage-pill');
  if (calcPillEl) calcPillEl.innerHTML = c.calcPill;
  var axLeadEl = document.querySelector('#calc-sheet-cta .card-navy p');
  if (axLeadEl) axLeadEl.innerHTML = c.axLead;
  var ctaBtns = document.querySelectorAll('#calc-sheet-cta .card-navy .cta-btn');
  c.ctaButtons.forEach(function(txt, i) { if (ctaBtns[i]) ctaBtns[i].textContent = txt; });
  var engBoundaryEl = document.querySelector('[data-testid="showcase-engineering-boundary"]');
  if (engBoundaryEl && c.engineeringBoundaryHtml) engBoundaryEl.innerHTML = c.engineeringBoundaryHtml;
  var footerStrongEl = document.querySelector('footer.showcase-footer > strong');
  if (footerStrongEl) footerStrongEl.textContent = c.footerStrong;
  var diagTitleEl = document.querySelector('.ak-diagram-title');
  if (diagTitleEl) diagTitleEl.innerHTML = c.diagTitle;
  var diagSearchEl = document.querySelector('.ak-diagram-search-input');
  if (diagSearchEl) diagSearchEl.setAttribute('placeholder', c.diagSearch);
  var diagSvgTitle = document.querySelector('.ak-diagram-svg .ak-title');
  if (diagSvgTitle) diagSvgTitle.textContent = l === 'vi'
    ? 'ai4UCheE — Kiến trúc Studio Kỹ thuật Hóa học AI-Native 3 Vùng'
    : 'ai4UCheE — 3-Zone AI-Native Chemical Engineering Studio Architecture';
  var diagSvgSub = document.querySelector('.ak-diagram-svg .ak-subtitle');
  if (diagSvgSub) diagSvgSub.textContent = l === 'vi'
    ? '6 Giáo trình Chuẩn · Bộ giải Tất định Python/TS · Đồng bộ Hai chiều <current-screen> Co-Pilot'
    : '6 Canonical Textbooks · Deterministic Python/TS Solvers · Bi-Directional <current-screen> Co-Pilot';
  var diagEdgeTexts = l === 'vi'
    ? ['Chuyển Phòng Lab / Sự cố', 'Mở Sự cố Nhà máy L1-L4', '<current-screen> & Thẻ +Hỏi', 'Kéo SVG / Núm số (0ms)', 'Quy tắc #12 & Bẫy 4x/psig', 'Kiểm chứng & Cắt PDF', 'Chỉ mục PyMuPDF / EPUB', 'Biên dịch Bản tính Rev 0']
    : ['Switch Lab / Preset Mission', 'Launch L1-L4 Plant Problem', '<current-screen> & +Ask Chips', 'Scrub SVG / Dials (0ms)', 'Rule #12 & 4x/psig Guardrails', 'Verify & High-DPI Crop', 'PyMuPDF / EPUB Index', 'Compile Rev 0 Calc Sheet'];
  document.querySelectorAll('.ak-edge-label text').forEach(function(tEl, i) { if (diagEdgeTexts[i]) tEl.textContent = diagEdgeTexts[i]; });
  var diagNodeLabels = l === 'vi'
    ? ['Vùng 1 · Thanh Điều khiển (5 Lab…', 'Vùng 2 · 55+ Đồ thị SVG Tương…', 'Vùng 3 · Trợ lý AI Co-Pilot…', 'Bảng Điều tra 6 Bước Fogler…', 'Toán ChE Client (DIPPR · Sw…', 'Sidecar Python FastAPI (Cool…', 'Kho 6 Sách (Perry 9e · Fogler…', 'Bản tính EPC QA/QC & SQLite…']
    : ['Zone 1 · Top Studio Bar (5 La…', 'Zone 2 · 55+ Interactive SVG…', 'Zone 3 · Bi-Directional AI Co…', '6-Stage Fogler Detective & Err…', 'Client ChE Math (DIPPR · Sw…', 'Python FastAPI Sidecar (Cool…', '6-Book Corpus (Perry 9e · Fo…', 'Senior EPC QA/QC Calc Shee…'];
  document.querySelectorAll('.ak-node-label').forEach(function(nEl, i) { if (diagNodeLabels[i]) nEl.textContent = diagNodeLabels[i]; });
  var diagToolbarBtns = [
    ['.ak-btn-reach-down', l === 'vi' ? '↓ Xuôi dòng' : '↓ Reach'],
    ['.ak-btn-reach-up', l === 'vi' ? '↑ Ngược dòng' : '↑ Reach'],
    ['.ak-btn-route', l === 'vi' ? '📍 Tuyến' : '📍 Route'],
    ['.ak-btn-lens', l === 'vi' ? '🔍 Vai trò' : '🔍 Lens'],
    ['.ak-btn-motion', l === 'vi' ? '▶ Phát lại' : '▶ Replay'],
    ['.ak-btn-share', l === 'vi' ? '📤 Thẻ chia sẻ' : '📤 Card']
  ];
  diagToolbarBtns.forEach(function(pair) {
    var b = document.querySelector(pair[0]);
    if (b) b.textContent = pair[1];
  });
  document.querySelectorAll('a[href^="/app"]').forEach(function(a) {
    var raw = a.getAttribute('href') || '/app';
    var base = raw.replace(/([?&])lang=(en|vi)(&|$)/, '$1').replace(/[?&]$/, '');
    a.setAttribute('href', l === 'vi' ? base + (base.indexOf('?') >= 0 ? '&lang=vi' : '?lang=vi') : base);
  });
  document.querySelectorAll('#hero .cta-btn:not(.secondary)').forEach(function (el) { el.textContent = c.heroCta; });
  document.querySelectorAll('#hero .cta-btn.secondary').forEach(function (el) { el.textContent = c.videoCta; });
  if (anchorTarget && typeof window !== 'undefined') {
    var mh = document.querySelector('.showcase-masthead');
    var mhH = mh ? mh.offsetHeight : 68;
    var topY = Math.max(0, anchorTarget.getBoundingClientRect().top + window.scrollY - mhH - 10);
    window.scrollTo({ top: topY, behavior: 'auto' });
  }
  document.dispatchEvent(new CustomEvent('showcase-locale', { detail: l }));
}
