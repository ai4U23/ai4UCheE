(function () {
  function replayMotion(svgEl) {
    if (!svgEl) return;
    svgEl.removeAttribute('data-motion');
    void svgEl.getBoundingClientRect();
    svgEl.setAttribute('data-motion', 'play');
  }

  function initDiagram(container) {
    if (!container || container.__ak_initialized) return;
    container.__ak_initialized = true;
    var dataEl = container.querySelector('script[type="application/json"].ak-diagram-data');
    if (!dataEl) return;
    var irData;
    try {
      irData = JSON.parse(dataEl.textContent);
    } catch (err) {
      console.error('Failed to parse diagram data:', err);
      return;
    }
    var state = {
      focusedNodeId: null,
      activeReach: null,
      activeRoute: null,
      activeLensIndex: -1,
      currentChapterIndex: 0,
      isPresentation: false
    };
    var root = container;
    var searchInput = container.querySelector('.ak-diagram-search-input');
    var nodes = Array.prototype.slice.call(container.querySelectorAll('.ak-node'));
    var edges = Array.prototype.slice.call(container.querySelectorAll('.ak-edge'));
    var themeBtn = container.querySelector('.ak-btn-theme');
    var presentBtn = container.querySelector('.ak-btn-present');
    var shareBtn = container.querySelector('.ak-btn-share');
    var reachDownBtn = container.querySelector('.ak-btn-reach-down');
    var reachUpBtn = container.querySelector('.ak-btn-reach-up');
    var routeBtn = container.querySelector('.ak-btn-route');
    var lensBtn = container.querySelector('.ak-btn-lens');
    var chapterPrevBtn = container.querySelector('.ak-btn-prev-chapter');
    var chapterNextBtn = container.querySelector('.ak-btn-next-chapter');
    var chapterLabel = container.querySelector('.ak-chapter-label');
    var motionBtn = container.querySelector('.ak-btn-motion');
    var svgEl = container.querySelector('.ak-diagram-svg');
    var outgoing = new Map();
    var incoming = new Map();
    var allRoles = new Set();
    nodes.forEach(function (n) {
      var role = n.getAttribute('data-role');
      if (role) allRoles.add(role);
    });
    var rolesList = Array.from(allRoles).sort();
    edges.forEach(function (edgeEl) {
      var from = edgeEl.getAttribute('data-from');
      var to = edgeEl.getAttribute('data-to');
      var edgeId = edgeEl.getAttribute('data-edge-id') || (from + '->' + to);
      if (!from || !to) return;
      if (!outgoing.has(from)) outgoing.set(from, []);
      outgoing.get(from).push({ to: to, edgeEl: edgeEl, edgeId: edgeId });
      if (!incoming.has(to)) incoming.set(to, []);
      incoming.get(to).push({ from: from, edgeEl: edgeEl, edgeId: edgeId });
    });
    var ctx = {
      state: state, nodes: nodes, edges: edges, outgoing: outgoing, incoming: incoming,
      rolesList: rolesList, chapterLabel: chapterLabel, irData: irData, root: root
    };
    if (motionBtn) motionBtn.addEventListener('click', function () { replayMotion(svgEl); });
    nodes.forEach(function (nodeEl) {
      nodeEl.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = nodeEl.getAttribute('data-node-id');
        if (state.focusedNodeId === id) AkDiagramHighlight.clearHighlights(ctx);
        else AkDiagramHighlight.focusNode(ctx, id);
      });
    });
    var viewport = container.querySelector('.ak-diagram-viewport');
    if (viewport) viewport.addEventListener('click', function () { AkDiagramHighlight.clearHighlights(ctx); });
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        var q = e.target.value.trim().toLowerCase();
        AkDiagramHighlight.clearHighlights(ctx);
        if (!q) return;
        nodes.forEach(function (n) {
          var label = (n.getAttribute('data-label') || '').toLowerCase();
          var id = (n.getAttribute('data-node-id') || '').toLowerCase();
          var desc = (n.getAttribute('data-desc') || '').toLowerCase();
          var role = (n.getAttribute('data-role') || '').toLowerCase();
          var hit = label.indexOf(q) >= 0 || id.indexOf(q) >= 0 || desc.indexOf(q) >= 0 || role.indexOf(q) >= 0;
          n.classList.toggle('is-focused', hit);
          n.classList.toggle('is-dimmed', !hit);
        });
      });
    }
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var nextTheme = (root.getAttribute('data-theme') || 'light') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', nextTheme);
        themeBtn.textContent = nextTheme === 'dark' ? '☀️' : '🌙';
      });
    }
    if (presentBtn) presentBtn.addEventListener('click', function () { AkDiagramRoute.togglePresentation(ctx); });
    if (shareBtn) shareBtn.addEventListener('click', function () { AkDiagramShare.exportCard(root, irData); });
    if (reachDownBtn) reachDownBtn.addEventListener('click', function () { AkDiagramHighlight.traceReach(ctx, null, 'downstream'); });
    if (reachUpBtn) reachUpBtn.addEventListener('click', function () { AkDiagramHighlight.traceReach(ctx, null, 'upstream'); });
    if (routeBtn) routeBtn.addEventListener('click', function () { AkDiagramRoute.cycleRoute(ctx); });
    if (lensBtn) lensBtn.addEventListener('click', function () { AkDiagramRoute.cycleRoleLens(ctx); });
    if (chapterPrevBtn) chapterPrevBtn.addEventListener('click', function () { AkDiagramRoute.setChapter(ctx, state.currentChapterIndex - 1); });
    if (chapterNextBtn) chapterNextBtn.addEventListener('click', function () { AkDiagramRoute.setChapter(ctx, state.currentChapterIndex + 1); });
    document.addEventListener('keydown', function (e) {
      var activeEl = document.activeElement;
      if (activeEl && activeEl.closest && activeEl.closest('.ax-share-wrap, #showcase-nav-drawer, .menu-toggle')) return;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') activeEl.blur();
        return;
      }
      if (e.key === '/') {
        if (searchInput) { e.preventDefault(); searchInput.focus(); }
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault(); AkDiagramRoute.togglePresentation(ctx);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault(); AkDiagramRoute.cycleRoute(ctx);
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault(); AkDiagramRoute.cycleRoleLens(ctx);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault(); replayMotion(svgEl);
      } else if (e.key === '[') {
        e.preventDefault(); AkDiagramRoute.setChapter(ctx, state.currentChapterIndex - 1);
      } else if (e.key === ']') {
        e.preventDefault(); AkDiagramRoute.setChapter(ctx, state.currentChapterIndex + 1);
      } else if (e.key === 'Escape') {
        if (state.isPresentation) AkDiagramRoute.togglePresentation(ctx);
        else AkDiagramHighlight.clearHighlights(ctx);
      }
    });
    if (irData.meta && irData.meta.views && irData.meta.views.length > 0) AkDiagramRoute.setChapter(ctx, 0);
  }

  function boot() {
    document.querySelectorAll('.ak-diagram-root').forEach(initDiagram);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.AgentKitDiagram = { init: initDiagram };
})();
