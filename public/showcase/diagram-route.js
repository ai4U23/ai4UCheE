var AkDiagramRoute = {
cycleRoleLens: function (ctx) {
  if (ctx.rolesList.length === 0) return;
  ctx.state.activeLensIndex = (ctx.state.activeLensIndex + 1) % (ctx.rolesList.length + 1);

  if (ctx.state.activeLensIndex === ctx.rolesList.length) {
    AkDiagramHighlight.clearHighlights(ctx);
    ctx.state.activeLens = null;
    return;
  }

  const roleName = ctx.rolesList[ctx.state.activeLensIndex];
  AkDiagramHighlight.clearHighlights(ctx);
  ctx.state.activeLens = roleName;

  ctx.nodes.forEach(n => {
    const role = n.getAttribute('data-role');
    if (role !== roleName) {
      n.classList.add('is-dimmed');
    } else {
      n.classList.add('is-focused');
    }
  });
},
cycleRoute: function (ctx) {
  if (ctx.nodes.length < 2) return;
  const src = ctx.nodes[0].getAttribute('data-node-id');
  const dst = ctx.nodes[ctx.nodes.length - 1].getAttribute('data-node-id');
  AkDiagramHighlight.traceShortestRoute(ctx, src, dst);
},
togglePresentation: function (ctx) {
  ctx.state.isPresentation = !ctx.state.isPresentation;
  ctx.root.classList.toggle('is-presentation', ctx.state.isPresentation);
},
setChapter: function (ctx, index) {
  const views = (ctx.irData.meta && ctx.irData.meta.views) || [];
  if (views.length === 0) return;
  if (index < 0) index = 0;
  if (index >= views.length) index = views.length - 1;
  ctx.state.currentChapterIndex = index;
  const chapter = views[index];

  if (ctx.chapterLabel) {
    ctx.chapterLabel.textContent = `${index + 1}/${views.length}: ${chapter.title || chapter.id}`;
  }

  AkDiagramHighlight.clearHighlights(ctx);
  if (chapter.focus_nodes && chapter.focus_nodes.length > 0) {
    AkDiagramHighlight.focusNodes(ctx, chapter.focus_nodes);
  } else if (chapter.highlight_route && chapter.highlight_route.length >= 2) {
    AkDiagramHighlight.traceShortestRoute(ctx, chapter.highlight_route[0], chapter.highlight_route[chapter.highlight_route.length - 1]);
  }
},
};
