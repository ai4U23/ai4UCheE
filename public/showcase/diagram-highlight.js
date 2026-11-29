var AkDiagramHighlight = {
clearHighlights: function (ctx) {
  ctx.nodes.forEach(n => {
    n.classList.remove('is-focused', 'is-dimmed');
  });
  ctx.edges.forEach(e => {
    e.classList.remove('is-highlighted', 'is-dimmed', 'is-active-trace');
  });
  ctx.state.focusedNodeId = null;
  ctx.state.activeReach = null;
  ctx.state.activeRoute = null;
},
focusNodes: function (ctx, nodeIds) {
  const ids = (nodeIds || []).filter(Boolean);
  AkDiagramHighlight.clearHighlights(ctx);
  if (ids.length === 0) {
    ctx.state.focusedNodeId = null;
    return;
  }
  ctx.state.focusedNodeId = ids[0];

  const focusSet = new Set(ids);
  const connectedNodeIds = new Set(ids);
  ids.forEach(id => {
    (ctx.outgoing.get(id) || []).forEach(e => connectedNodeIds.add(e.to));
    (ctx.incoming.get(id) || []).forEach(e => connectedNodeIds.add(e.from));
  });

  ctx.nodes.forEach(n => {
    const id = n.getAttribute('data-node-id');
    if (focusSet.has(id)) {
      n.classList.add('is-focused');
    } else if (!connectedNodeIds.has(id)) {
      n.classList.add('is-dimmed');
    }
  });

  ctx.edges.forEach(e => {
    const from = e.getAttribute('data-from');
    const to = e.getAttribute('data-to');
    if (focusSet.has(from) || focusSet.has(to)) {
      e.classList.add('is-highlighted');
    } else {
      e.classList.add('is-dimmed');
    }
  });
},
focusNode: function (ctx, nodeId) {
  AkDiagramHighlight.focusNodes(ctx, nodeId ? [nodeId] : []);
},
traceReach: function (ctx, nodeId, direction) {
  const targetId = nodeId || ctx.state.focusedNodeId || (ctx.nodes[0] ? ctx.nodes[0].getAttribute('data-node-id') : null);
  if (!targetId) return;
  AkDiagramHighlight.clearHighlights(ctx);
  ctx.state.focusedNodeId = targetId;
  ctx.state.activeReach = direction;

  const reachedNodes = new Set([targetId]);
  const reachedEdges = new Set();
  const queue = [targetId];

  while (queue.length > 0) {
    const current = queue.shift();
    const neighbors = (direction === 'downstream') ? (ctx.outgoing.get(current) || []) : (ctx.incoming.get(current) || []);
    neighbors.forEach(item => {
      const nextNode = (direction === 'downstream') ? item.to : item.from;
      reachedEdges.add(item.edgeEl);
      if (!reachedNodes.has(nextNode)) {
        reachedNodes.add(nextNode);
        queue.push(nextNode);
      }
    });
  }

  ctx.nodes.forEach(n => {
    const id = n.getAttribute('data-node-id');
    if (id === targetId) {
      n.classList.add('is-focused');
    } else if (!reachedNodes.has(id)) {
      n.classList.add('is-dimmed');
    }
  });

  ctx.edges.forEach(e => {
    if (reachedEdges.has(e)) {
      e.classList.add('is-highlighted', 'is-active-trace');
    } else {
      e.classList.add('is-dimmed');
    }
  });
},
traceShortestRoute: function (ctx, sourceId, targetId) {
  if (!sourceId || !targetId || sourceId === targetId) return;
  AkDiagramHighlight.clearHighlights(ctx);

  const queue = [[sourceId]];
  const visited = new Set([sourceId]);
  let shortestPath = null;

  while (queue.length > 0) {
    const path = queue.shift();
    const current = path[path.length - 1];
    if (current === targetId) {
      shortestPath = path;
      break;
    }
    const neighbors = ctx.outgoing.get(current) || [];
    const sorted = [...neighbors].sort((a, b) => a.to.localeCompare(b.to));
    for (const item of sorted) {
      if (!visited.has(item.to)) {
        visited.add(item.to);
        queue.push([...path, item.to]);
      }
    }
  }

  if (!shortestPath) return;

  const pathNodes = new Set(shortestPath);
  const pathEdges = new Set();

  for (let i = 0; i < shortestPath.length - 1; i++) {
    const u = shortestPath[i];
    const v = shortestPath[i + 1];
    const edgeObj = (ctx.outgoing.get(u) || []).find(e => e.to === v);
    if (edgeObj) pathEdges.add(edgeObj.edgeEl);
  }

  ctx.nodes.forEach(n => {
    const id = n.getAttribute('data-node-id');
    if (!pathNodes.has(id)) n.classList.add('is-dimmed');
    else if (id === sourceId || id === targetId) n.classList.add('is-focused');
  });

  ctx.edges.forEach(e => {
    if (pathEdges.has(e)) e.classList.add('is-highlighted', 'is-active-trace');
    else e.classList.add('is-dimmed');
  });
},
};
