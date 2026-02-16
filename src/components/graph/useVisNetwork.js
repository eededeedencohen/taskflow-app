import { useRef, useEffect, useCallback } from 'react';
import { Network, DataSet } from 'vis-network/standalone';
import drawCustomNode from './drawCustomNode';

export default function useVisNetwork({
  tasks,
  onDoubleClick,
  onAddDependency,
  onRemoveDependency,
  onReconnectDependency,
  onPositionUpdate,
  onBulkPositionUpdate,
  onEdgeRightClick,
}) {
  const containerRef = useRef(null);
  const networkRef = useRef(null);
  const nodesRef = useRef(null);
  const edgesRef = useRef(null);
  const tasksRef = useRef(tasks);
  const clusterBoxesRef = useRef([]);
  const initializedRef = useRef(false);

  // Stable refs for callbacks so the init effect doesn't re-run
  const callbacksRef = useRef({
    onDoubleClick,
    onAddDependency,
    onReconnectDependency,
    onPositionUpdate,
    onBulkPositionUpdate,
    onEdgeRightClick,
  });
  useEffect(() => {
    callbacksRef.current = {
      onDoubleClick,
      onAddDependency,
      onReconnectDependency,
      onPositionUpdate,
      onBulkPositionUpdate,
      onEdgeRightClick,
    };
  });

  const interactionRef = useRef({
    isDragging: false,
    mode: null,
    startNode: null,
    dragPos: { x: 0, y: 0 },
    dragEdgeId: null,
    originalTo: null,
  });

  const groupDragRef = useRef({
    active: false,
    nodeIds: [],
    startPointer: { x: 0, y: 0 },
    startPositions: {},
  });

  // Keep tasks ref in sync
  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const buildTooltipHTML = useCallback((task) => {
    const subs = task.subtasks || [];
    const total = subs.length;
    const done = subs.filter((s) => s.isCompleted).length;
    const progress = total > 0 ? Math.round((done / total) * 100) : 0;

    let statusColor = '#94a3b8';
    if (task.status === 'Completed') statusColor = '#4ade80';
    else if (task.status === 'In Progress') statusColor = '#facc15';
    else if (task.status === 'Stuck') statusColor = '#f87171';

    const dead = task.deadline
      ? new Date(task.deadline).toLocaleDateString('he-IL')
      : '-';

    const div = document.createElement('div');
    div.className = 'tooltip-container';
    div.innerHTML = `
      <div style="background:rgba(59,130,246,0.15);padding:12px 15px;border-bottom:3px solid ${statusColor}">
        <div style="font-weight:700;font-size:1.1rem;color:#60a5fa;margin-bottom:2px">${task.name}</div>
        <div style="font-size:0.75rem;color:#94a3b8">#${task._id?.slice(-6) || ''}</div>
      </div>
      <div style="padding:15px">
        <div style="font-size:0.9rem;line-height:1.5;color:#cbd5e1;margin-bottom:15px">${task.description || 'אין תיאור'}</div>
        <div style="margin:10px 0;color:#cbd5e1;font-size:0.85rem">התקדמות: ${done} מתוך ${total}</div>
        <div style="background:rgba(255,255,255,0.1);height:6px;border-radius:3px;overflow:hidden">
          <div style="width:${progress}%;background:${statusColor};height:100%"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;border-top:1px solid rgba(255,255,255,0.1);padding-top:10px">
          <div><span style="font-size:0.75rem;color:#64748b">יעד</span><br/><span style="font-weight:600;font-size:0.9rem;color:#f8fafc">${dead}</span></div>
          <div><span style="font-size:0.75rem;color:#64748b">סטטוס</span><br/><span style="font-weight:600;font-size:0.9rem;color:${statusColor}">${task.status}</span></div>
        </div>
      </div>
    `;
    return div;
  }, []);

  const drawGroupBackgrounds = useCallback((ctx) => {
    const nodes = nodesRef.current;
    const edges = edgesRef.current;
    const network = networkRef.current;
    if (!nodes || !edges || !network) return;

    const nodeIds = nodes.getIds();
    if (nodeIds.length === 0) return;

    clusterBoxesRef.current = [];
    const visited = new Set();
    const clusters = [];
    const adj = {};
    nodeIds.forEach((id) => (adj[id] = []));
    edges.get().forEach((e) => {
      if (adj[e.from]) adj[e.from].push(e.to);
      if (adj[e.to]) adj[e.to].push(e.from);
    });

    nodeIds.forEach((startNode) => {
      if (!visited.has(startNode)) {
        const cluster = [];
        const queue = [startNode];
        visited.add(startNode);
        while (queue.length > 0) {
          const u = queue.shift();
          cluster.push(u);
          if (adj[u]) {
            adj[u].forEach((v) => {
              if (!visited.has(v)) {
                visited.add(v);
                queue.push(v);
              }
            });
          }
        }
        clusters.push(cluster);
      }
    });

    const positions = network.getPositions();
    const colors = [
      { fill: 'rgba(59, 130, 246, 0.08)', border: 'rgba(59, 130, 246, 0.2)' },
      { fill: 'rgba(16, 185, 129, 0.08)', border: 'rgba(16, 185, 129, 0.2)' },
      { fill: 'rgba(245, 158, 11, 0.08)', border: 'rgba(245, 158, 11, 0.2)' },
      { fill: 'rgba(239, 68, 68, 0.08)', border: 'rgba(239, 68, 68, 0.2)' },
      { fill: 'rgba(139, 92, 246, 0.08)', border: 'rgba(139, 92, 246, 0.2)' },
      { fill: 'rgba(236, 72, 153, 0.08)', border: 'rgba(236, 72, 153, 0.2)' },
      { fill: 'rgba(14, 165, 233, 0.08)', border: 'rgba(14, 165, 233, 0.2)' },
    ];

    clusters.forEach((cluster, index) => {
      if (cluster.length < 2) return;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      cluster.forEach((id) => {
        if (positions[id]) {
          minX = Math.min(minX, positions[id].x - 130);
          maxX = Math.max(maxX, positions[id].x + 130);
          minY = Math.min(minY, positions[id].y - 80);
          maxY = Math.max(maxY, positions[id].y + 80);
        }
      });

      const padding = 20;
      const rect = {
        minX: minX - padding, minY: minY - padding,
        maxX: maxX + padding, maxY: maxY + padding,
      };
      clusterBoxesRef.current.push({ nodeIds: cluster, rect });

      const style = colors[index % colors.length];
      ctx.save();
      ctx.fillStyle = style.fill;
      ctx.strokeStyle = style.border;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.roundRect(rect.minX, rect.minY, rect.maxX - rect.minX, rect.maxY - rect.minY, 20);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }, []);

  // ============================================================
  // ONE-TIME INIT: create the network, attach events, never re-run
  // ============================================================
  useEffect(() => {
    if (!containerRef.current || initializedRef.current) return;

    const container = containerRef.current;
    const interaction = interactionRef.current;
    const groupDrag = groupDragRef.current;

    const nodesDS = new DataSet();
    const edgesDS = new DataSet();
    nodesRef.current = nodesDS;
    edgesRef.current = edgesDS;

    const options = {
      physics: { enabled: false },
      layout: { hierarchical: false },
      interaction: {
        hover: true,
        navigationButtons: true,
        keyboard: true,
        selectConnectedEdges: false,
        multiselect: true,
        tooltipDelay: 100,
      },
      manipulation: { enabled: false },
    };

    const network = new Network(container, { nodes: nodesDS, edges: edgesDS }, options);
    networkRef.current = network;
    initializedRef.current = true;

    // --- Events ---

    network.on('beforeDrawing', (ctx) => drawGroupBackgrounds(ctx));

    network.on('afterDrawing', (ctx) => {
      if (interaction.isDragging && interaction.startNode) {
        const startPos = network.getPositions([interaction.startNode])[interaction.startNode];
        if (!startPos) return;
        ctx.beginPath();
        ctx.moveTo(startPos.x, startPos.y);
        const canvasPos = network.DOMtoCanvas({ x: interaction.dragPos.x, y: interaction.dragPos.y });
        ctx.lineTo(canvasPos.x, canvasPos.y);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        const targetNode = network.getNodeAt(interaction.dragPos);
        if (targetNode && targetNode !== interaction.startNode) {
          const tPos = network.getPositions([targetNode])[targetNode];
          if (tPos) {
            const gradient = ctx.createRadialGradient(tPos.x, tPos.y, 20, tPos.x, tPos.y, 60);
            gradient.addColorStop(0, 'rgba(59, 130, 246, 0.2)');
            gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
            ctx.beginPath();
            ctx.arc(tPos.x, tPos.y, 60, 0, 2 * Math.PI);
            ctx.fillStyle = gradient;
            ctx.fill();
          }
        }
      }
    });

    network.on('click', (params) => {
      if (params.event.srcEvent.altKey && params.nodes.length > 0) {
        const startNodeId = params.nodes[0];
        const visited = new Set();
        const queue = [startNodeId];
        visited.add(startNodeId);
        const adj = {};
        nodesDS.getIds().forEach((id) => (adj[id] = []));
        edgesDS.get().forEach((e) => {
          if (adj[e.from]) adj[e.from].push(e.to);
          if (adj[e.to]) adj[e.to].push(e.from);
        });
        while (queue.length > 0) {
          const u = queue.shift();
          if (adj[u]) adj[u].forEach((v) => { if (!visited.has(v)) { visited.add(v); queue.push(v); } });
        }
        network.selectNodes(Array.from(visited));
      }
    });

    const onMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      interaction.dragPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };

      if (!interaction.isDragging && !groupDrag.active) {
        const canvasPos = network.DOMtoCanvas(interaction.dragPos);
        const hoveredIdx = clusterBoxesRef.current.findIndex(
          (c) =>
            canvasPos.x >= c.rect.minX && canvasPos.x <= c.rect.maxX &&
            canvasPos.y >= c.rect.minY && canvasPos.y <= c.rect.maxY
        );
        container.style.cursor = hoveredIdx !== -1 ? 'grab' : 'default';
      }

      if (groupDrag.active) {
        const canvasPos = network.DOMtoCanvas(interaction.dragPos);
        const dx = canvasPos.x - groupDrag.startPointer.x;
        const dy = canvasPos.y - groupDrag.startPointer.y;
        groupDrag.nodeIds.forEach((id) => {
          const startPos = groupDrag.startPositions[id];
          if (startPos) network.moveNode(id, startPos.x + dx, startPos.y + dy);
        });
      }
      network.redraw();
    };

    const onMouseDown = (e) => {
      if (e.button === 2) {
        const pointer = { x: e.layerX, y: e.layerY };

        const edgeId = network.getEdgeAt(pointer);
        if (edgeId) {
          const edge = edgesDS.get(edgeId);
          if (edge && edge.from && edge.to) {
            interaction.isDragging = true;
            interaction.mode = 'reconnect';
            interaction.startNode = edge.from;
            interaction.dragEdgeId = edgeId;
            interaction.originalTo = edge.to;
            container.style.cursor = 'crosshair';
            e.preventDefault();
            return;
          }
        }

        const nodeId = network.getNodeAt(pointer);
        if (nodeId) {
          interaction.isDragging = true;
          interaction.mode = 'create';
          interaction.startNode = nodeId;
          container.style.cursor = 'crosshair';
          e.preventDefault();
          return;
        }

        const canvasPos = network.DOMtoCanvas(pointer);
        const hit = clusterBoxesRef.current.find(
          (c) =>
            canvasPos.x >= c.rect.minX && canvasPos.x <= c.rect.maxX &&
            canvasPos.y >= c.rect.minY && canvasPos.y <= c.rect.maxY
        );
        if (hit) {
          groupDrag.active = true;
          groupDrag.nodeIds = hit.nodeIds.slice();
          groupDrag.startPointer = canvasPos;
          groupDrag.startPositions = network.getPositions(groupDrag.nodeIds);
          network.setOptions({ interaction: { dragNodes: false } });
          network.selectNodes(groupDrag.nodeIds);
          container.style.cursor = 'move';
          e.preventDefault();
        }
      }
    };

    const onMouseUp = async (e) => {
      if (e.button === 2 && groupDrag.active) {
        const positions = network.getPositions(groupDrag.nodeIds);
        const updates = groupDrag.nodeIds
          .map((id) => positions[id] ? { id, x: positions[id].x, y: positions[id].y } : null)
          .filter(Boolean);
        if (callbacksRef.current.onBulkPositionUpdate && updates.length > 0) {
          callbacksRef.current.onBulkPositionUpdate(updates);
        }

        groupDrag.active = false;
        groupDrag.nodeIds = [];
        groupDrag.startPositions = {};
        network.setOptions({ interaction: { dragNodes: true } });
        container.style.cursor = 'default';
        network.redraw();
        return;
      }

      if (e.button === 2 && interaction.isDragging) {
        const endNodeId = network.getNodeAt({ x: e.layerX, y: e.layerY });
        if (endNodeId && endNodeId !== interaction.startNode) {
          if (interaction.mode === 'create') {
            callbacksRef.current.onAddDependency?.(interaction.startNode, endNodeId);
          } else if (interaction.mode === 'reconnect') {
            callbacksRef.current.onReconnectDependency?.(
              interaction.dragEdgeId,
              interaction.startNode,
              interaction.originalTo,
              endNodeId
            );
          }
        }
        interaction.isDragging = false;
        interaction.mode = null;
        interaction.startNode = null;
        interaction.dragEdgeId = null;
        interaction.originalTo = null;
        container.style.cursor = 'default';
        network.redraw();
      }
    };

    const onContextMenu = (e) => {
      e.preventDefault();
      if (!interaction.isDragging) {
        const edgeId = network.getEdgeAt({ x: e.layerX, y: e.layerY });
        if (edgeId) callbacksRef.current.onEdgeRightClick?.(edgeId, e.clientX, e.clientY);
      }
      return false;
    };

    container.addEventListener('mousemove', onMouseMove);
    container.addEventListener('mousedown', onMouseDown);
    container.addEventListener('mouseup', onMouseUp);
    container.addEventListener('contextmenu', onContextMenu);

    network.on('doubleClick', (params) => {
      if (params.nodes.length > 0) callbacksRef.current.onDoubleClick?.(params.nodes[0]);
    });

    network.on('dragEnd', (params) => {
      if (params.nodes.length > 0) {
        const positions = network.getPositions(params.nodes);
        params.nodes.forEach((nodeId) => {
          if (positions[nodeId]) {
            callbacksRef.current.onPositionUpdate?.(nodeId, positions[nodeId].x, positions[nodeId].y);
          }
        });
      }
    });

    return () => {
      container.removeEventListener('mousemove', onMouseMove);
      container.removeEventListener('mousedown', onMouseDown);
      container.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('contextmenu', onContextMenu);
      network.destroy();
      networkRef.current = null;
      initializedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================
  // INCREMENTAL SYNC: diff tasks → DataSets without resetting view
  // ============================================================
  useEffect(() => {
    const nodes = nodesRef.current;
    const edges = edgesRef.current;
    if (!nodes || !edges) return;

    // --- Sync nodes ---
    const currentNodeIds = new Set(nodes.getIds());
    const newNodeIds = new Set(tasks.map((t) => t._id));

    // Remove deleted nodes
    currentNodeIds.forEach((id) => {
      if (!newNodeIds.has(id)) nodes.remove(id);
    });

    // Add or update nodes
    const isFirstLoad = currentNodeIds.size === 0 && tasks.length > 0;
    tasks.forEach((t) => {
      const nodeData = {
        id: t._id,
        label: ' ',
        title: buildTooltipHTML(t),
        shape: 'custom',
        ctxRenderer: ({ ctx, x, y, state: { selected, hover } }) => {
          const currentTask = tasksRef.current.find((task) => task._id === t._id) || t;
          return drawCustomNode(ctx, x, y, selected, hover, currentTask);
        },
      };

      if (!currentNodeIds.has(t._id)) {
        // New node - set initial position
        nodes.add({ ...nodeData, x: t.position?.x || 0, y: t.position?.y || 0 });
      } else {
        // Existing node - update data only, keep current canvas position
        nodes.update(nodeData);
      }
    });

    // --- Sync edges ---
    const newEdgesMap = new Map();
    tasks.forEach((t) => {
      if (t.dependencies) {
        t.dependencies.forEach((dep) => {
          const depId = typeof dep === 'object' ? dep._id : dep;
          const edgeId = `${depId}-${t._id}`;
          newEdgesMap.set(edgeId, { from: depId, to: t._id });
        });
      }
    });

    const currentEdgeIds = new Set(edges.getIds());

    // Remove old edges
    currentEdgeIds.forEach((id) => {
      if (!newEdgesMap.has(id)) edges.remove(id);
    });

    // Add new edges
    newEdgesMap.forEach((val, id) => {
      if (!currentEdgeIds.has(id)) {
        edges.add({
          id,
          from: val.from,
          to: val.to,
          arrows: 'to',
          color: { color: 'rgba(255,255,255,0.4)' },
          width: 2,
          smooth: { enabled: true, type: 'continuous' },
        });
      }
    });

    // Fit only on first load
    if (isFirstLoad && networkRef.current) {
      networkRef.current.fit({ animation: false });
    }
  }, [tasks, buildTooltipHTML]);

  // Auto layout
  const autoLayout = useCallback(() => {
    const network = networkRef.current;
    if (!network) return;

    const originalOptions = {
      physics: { enabled: false },
      layout: { hierarchical: false },
      interaction: {
        hover: true,
        navigationButtons: true,
        keyboard: true,
        selectConnectedEdges: false,
        multiselect: true,
      },
      manipulation: { enabled: false },
    };

    network.setOptions({
      layout: {
        hierarchical: {
          enabled: true,
          direction: 'LR',
          sortMethod: 'directed',
          nodeSpacing: 200,
          levelSeparation: 350,
        },
      },
      physics: { enabled: false },
    });

    setTimeout(() => {
      const positions = network.getPositions();
      const updates = Object.entries(positions).map(([id, pos]) => ({
        id,
        x: pos.x,
        y: pos.y,
      }));

      network.setOptions(originalOptions);

      const nodeUpdates = updates.map((u) => ({
        id: u.id,
        x: u.x,
        y: u.y,
        fixed: { x: false, y: false },
      }));
      nodesRef.current?.update(nodeUpdates);
      network.fit();

      callbacksRef.current.onBulkPositionUpdate?.(updates);
    }, 1000);
  }, []);

  const setHoverEnabled = useCallback((enabled) => {
    if (!networkRef.current) return;
    networkRef.current.setOptions({ interaction: { hover: enabled } });
    if (!enabled) {
      // Remove any existing tooltip that's already visible
      const tooltip = containerRef.current?.querySelector('.vis-tooltip');
      if (tooltip) tooltip.style.visibility = 'hidden';
    }
  }, []);

  return { containerRef, autoLayout, setHoverEnabled };
}
