import { useRef, useEffect, useCallback } from 'react';
import { Network, DataSet } from 'vis-network/standalone';
import drawCustomNode from './drawCustomNode';
import { translateStatus } from '../../utils/statusHelpers';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function getCSSVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

const STATUS_COLORS = {
  Completed: '#22c55e',
  'In Progress': '#f97316',
  Stuck: '#ef4444',
  Pending: '#6366f1',
};

export default function useVisNetwork({
  tasks,
  onDoubleClick,
  onAddDependency,
  onReconnectDependency,
  onPositionUpdate,
  onBulkPositionUpdate,
  onEdgeRightClick,
  onGroupLabelClick,
  onPasteTasks,
  onDeleteTasks,
}) {
  const containerRef = useRef(null);
  const networkRef = useRef(null);
  const nodesRef = useRef(null);
  const edgesRef = useRef(null);
  const tasksRef = useRef(tasks);
  const clusterBoxesRef = useRef([]);
  const initializedRef = useRef(false);

  // Group collapse refs
  const collapsedGroupsRef = useRef(new Map());
  const groupLabelBoxesRef = useRef([]);
  const collapsedCardBoxesRef = useRef([]);
  const collapsedCardDragRef = useRef({
    active: false,
    clusterKey: null,
    startPointerCanvas: { x: 0, y: 0 },
    startCenter: { x: 0, y: 0 },
    moved: false,
  });
  const animationsRef = useRef(new Map());
  const clickTimerRef = useRef(null);
  const hoveredEditBtnKeyRef = useRef(null);
  const clipboardRef = useRef([]);

  const callbacksRef = useRef({
    onDoubleClick,
    onAddDependency,
    onReconnectDependency,
    onPositionUpdate,
    onBulkPositionUpdate,
    onEdgeRightClick,
    onGroupLabelClick,
    onPasteTasks,
    onDeleteTasks,
  });
  useEffect(() => {
    callbacksRef.current = {
      onDoubleClick,
      onAddDependency,
      onReconnectDependency,
      onPositionUpdate,
      onBulkPositionUpdate,
      onEdgeRightClick,
      onGroupLabelClick,
      onPasteTasks,
      onDeleteTasks,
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

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  // ============================================================
  // COLLAPSE / EXPAND
  // ============================================================

  const collapseGroup = useCallback((clusterKey, groupName, nodeIds) => {
    const network = networkRef.current;
    if (!network || !groupName) return;

    const positions = network.getPositions(nodeIds);
    const posValues = Object.values(positions);
    if (posValues.length === 0) return;

    const center = {
      x: posValues.reduce((s, p) => s + p.x, 0) / posValues.length,
      y: posValues.reduce((s, p) => s + p.y, 0) / posValues.length,
    };

    const clusterTasks = nodeIds
      .map((id) => tasksRef.current.find((t) => t._id === id))
      .filter(Boolean);
    const totalSubtasks = clusterTasks.reduce((sum, t) => sum + (t.subtasks?.length || 0), 0);
    const completedSubtasks = clusterTasks.reduce(
      (sum, t) => sum + (t.subtasks?.filter((s) => s.isCompleted).length || 0),
      0
    );

    const statusCounts = {};
    clusterTasks.forEach((t) => {
      statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
    });
    const dominantStatus =
      Object.entries(statusCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Pending';

    const originalPositions = { ...positions };
    const tasksSummary = {
      totalSubtasks,
      completedSubtasks,
      dominantColor: STATUS_COLORS[dominantStatus] || '#6366f1',
      taskCount: clusterTasks.length,
    };

    // Collect edges to hide mid-animation
    const nodeIdSet = new Set(nodeIds);
    const edgesDS = edgesRef.current;
    const edgesToHide = [];
    if (edgesDS) {
      edgesDS.get().forEach((e) => {
        if (nodeIdSet.has(e.from) || nodeIdSet.has(e.to)) {
          edgesToHide.push(e.id);
        }
      });
    }

    // Start collapse animation
    let edgesHidden = false;
    animationsRef.current.set(clusterKey, {
      type: 'collapse',
      startTime: performance.now(),
      duration: 400,
      nodeIds: [...nodeIds],
      originalPositions,
      center,
      groupName,
      tasksSummary,
    });

    const animate = (now) => {
      const anim = animationsRef.current.get(clusterKey);
      if (!anim || anim.type !== 'collapse') return;

      const progress = Math.min((now - anim.startTime) / anim.duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic

      // Hide edges at 35% progress
      if (!edgesHidden && progress >= 0.35 && edgesDS && edgesToHide.length > 0) {
        edgesDS.update(edgesToHide.map((id) => ({ id, hidden: true })));
        edgesHidden = true;
      }

      nodeIds.forEach((id) => {
        const start = anim.originalPositions[id];
        if (start) {
          network.moveNode(
            id,
            start.x + (center.x - start.x) * eased,
            start.y + (center.y - start.y) * eased
          );
        }
      });

      network.redraw();

      if (progress >= 1) {
        animationsRef.current.delete(clusterKey);
        nodesRef.current?.update(nodeIds.map((id) => ({ id, hidden: true })));
        collapsedGroupsRef.current.set(clusterKey, {
          groupName,
          nodeIds: [...nodeIds],
          center,
          originalPositions,
          tasksSummary,
        });
        // Restore original positions (hidden, for expand later)
        nodeIds.forEach((id) => {
          const pos = originalPositions[id];
          if (pos) network.moveNode(id, pos.x, pos.y);
        });
        network.redraw();
      } else {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }, []);

  const expandGroup = useCallback((clusterKey) => {
    const network = networkRef.current;
    if (!network) return;

    const collapsed = collapsedGroupsRef.current.get(clusterKey);
    if (!collapsed) return;

    const targetPositions = collapsed.originalPositions || {};
    const center = { ...collapsed.center };

    // Unhide nodes at center position
    nodesRef.current?.update(collapsed.nodeIds.map((id) => ({ id, hidden: false })));
    collapsed.nodeIds.forEach((id) => {
      network.moveNode(id, center.x, center.y);
    });

    // Show edges immediately when expanding
    const nodeIdSet = new Set(collapsed.nodeIds);
    const edgesDS = edgesRef.current;
    if (edgesDS) {
      const edgesToShow = [];
      edgesDS.get().forEach((e) => {
        if ((nodeIdSet.has(e.from) || nodeIdSet.has(e.to)) && e.hidden) {
          edgesToShow.push(e.id);
        }
      });
      if (edgesToShow.length > 0) {
        edgesDS.update(edgesToShow.map((id) => ({ id, hidden: false })));
      }
    }

    collapsedGroupsRef.current.delete(clusterKey);

    // Start expand animation
    animationsRef.current.set(clusterKey, {
      type: 'expand',
      startTime: performance.now(),
      duration: 400,
      nodeIds: [...collapsed.nodeIds],
      center,
      targetPositions,
      groupName: collapsed.groupName,
      tasksSummary: collapsed.tasksSummary,
    });

    const animate = (now) => {
      const anim = animationsRef.current.get(clusterKey);
      if (!anim || anim.type !== 'expand') return;

      const progress = Math.min((now - anim.startTime) / anim.duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      anim.nodeIds.forEach((id) => {
        const target = anim.targetPositions[id];
        if (target) {
          network.moveNode(
            id,
            center.x + (target.x - center.x) * eased,
            center.y + (target.y - center.y) * eased
          );
        }
      });

      network.redraw();

      if (progress >= 1) {
        animationsRef.current.delete(clusterKey);
        anim.nodeIds.forEach((id) => {
          const target = anim.targetPositions[id];
          if (target) network.moveNode(id, target.x, target.y);
        });
        network.redraw();
      } else {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }, []);

  // ============================================================
  // TOOLTIP
  // ============================================================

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
      <div style="background:rgba(var(--primary-rgb),0.15);padding:12px 15px;border-bottom:3px solid ${statusColor}">
        <div style="font-weight:700;font-size:1.1rem;color:var(--primary-light);margin-bottom:2px">${task.name}</div>
        <div style="font-size:0.75rem;color:var(--text-muted)">#${task._id?.slice(-6) || ''}</div>
      </div>
      <div style="padding:15px">
        <div style="font-size:0.9rem;line-height:1.5;color:var(--text-tertiary);margin-bottom:15px">${task.description || 'אין תיאור'}</div>
        <div style="margin:10px 0;color:var(--text-tertiary);font-size:0.85rem">התקדמות: ${done} מתוך ${total}</div>
        <div style="background:var(--border-subtle);height:6px;border-radius:3px;overflow:hidden">
          <div style="width:${progress}%;background:${statusColor};height:100%"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;border-top:1px solid var(--border-light);padding-top:10px">
          <div><span style="font-size:0.75rem;color:var(--text-faint)">יעד</span><br/><span style="font-weight:600;font-size:0.9rem;color:var(--text-primary)">${dead}</span></div>
          <div><span style="font-size:0.75rem;color:var(--text-faint)">סטטוס</span><br/><span style="font-weight:600;font-size:0.9rem;color:${statusColor}">${translateStatus(task.status)}</span></div>
        </div>
      </div>
    `;
    return div;
  }, []);

  // ============================================================
  // DRAW GROUP BACKGROUNDS + LABELS + COLLAPSED CARDS
  // ============================================================

  const drawGroupBackgrounds = useCallback((ctx) => {
    const nodes = nodesRef.current;
    const edges = edgesRef.current;
    const network = networkRef.current;
    if (!nodes || !edges || !network) return;

    const nodeIds = nodes.getIds();
    if (nodeIds.length === 0) return;

    clusterBoxesRef.current = [];
    groupLabelBoxesRef.current = [];
    collapsedCardBoxesRef.current = [];

    // BFS to find connected components
    const visited = new Set();
    const clusters = [];
    const adj = {};
    nodeIds.forEach((id) => (adj[id] = []));
    edges.get().forEach((e) => {
      if (adj[e.from]) adj[e.from].push(e.to);
      if (adj[e.to]) adj[e.to].push(e.from);
    });

    // Include hidden nodes from collapsed groups
    collapsedGroupsRef.current.forEach((collapsed) => {
      collapsed.nodeIds.forEach((id) => {
        if (!adj[id]) adj[id] = [];
      });
    });

    const allNodeIds = new Set([...nodeIds, ...[...collapsedGroupsRef.current.values()].flatMap((c) => c.nodeIds)]);

    allNodeIds.forEach((startNode) => {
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
      { fill: 'rgba(59, 130, 246, 0.08)', border: 'rgba(59, 130, 246, 0.2)', solid: 'rgba(59, 130, 246, 0.7)' },
      { fill: 'rgba(16, 185, 129, 0.08)', border: 'rgba(16, 185, 129, 0.2)', solid: 'rgba(16, 185, 129, 0.7)' },
      { fill: 'rgba(245, 158, 11, 0.08)', border: 'rgba(245, 158, 11, 0.2)', solid: 'rgba(245, 158, 11, 0.7)' },
      { fill: 'rgba(239, 68, 68, 0.08)', border: 'rgba(239, 68, 68, 0.2)', solid: 'rgba(239, 68, 68, 0.7)' },
      { fill: 'rgba(139, 92, 246, 0.08)', border: 'rgba(139, 92, 246, 0.2)', solid: 'rgba(139, 92, 246, 0.7)' },
      { fill: 'rgba(236, 72, 153, 0.08)', border: 'rgba(236, 72, 153, 0.2)', solid: 'rgba(236, 72, 153, 0.7)' },
      { fill: 'rgba(14, 165, 233, 0.08)', border: 'rgba(14, 165, 233, 0.2)', solid: 'rgba(14, 165, 233, 0.7)' },
    ];

    clusters.forEach((cluster, index) => {
      if (cluster.length < 2) return;

      const style = colors[index % colors.length];

      // Check if this cluster overlaps with a collapsed group
      let collapsedEntry = null;
      collapsedGroupsRef.current.forEach((val, key) => {
        const overlap = val.nodeIds.some((id) => cluster.includes(id));
        if (overlap) collapsedEntry = { key, ...val };
      });

      // ── COLLAPSED CARD ──
      if (collapsedEntry) {
        const { center, tasksSummary } = collapsedEntry;
        // Read live group name from tasks (in case it was just edited)
        const liveClusterTasks = collapsedEntry.nodeIds
          .map((id) => tasksRef.current.find((t) => t._id === id))
          .filter(Boolean);
        const groupName = liveClusterTasks.find((t) => t.groupName)?.groupName || collapsedEntry.groupName;
        if (groupName !== collapsedEntry.groupName) {
          const stored = collapsedGroupsRef.current.get(collapsedEntry.key);
          if (stored) stored.groupName = groupName;
        }
        // ── Theme-aware colors ──
        ctx.save();
        const textPrimary = getCSSVar('--text-primary') || '#f8fafc';
        const textMuted = getCSSVar('--text-muted') || '#94a3b8';
        const textDim = getCSSVar('--text-dim') || '#475569';
        const borderSubtle = getCSSVar('--border-subtle') || 'rgba(255,255,255,0.06)';
        const borderLight = getCSSVar('--border-light') || 'rgba(255,255,255,0.1)';
        const bgSecondary = getCSSVar('--bg-secondary') || '#1e293b';
        const bgPrimary = getCSSVar('--bg-primary') || '#0f172a';
        const dominantColor = tasksSummary.dominantColor;

        // ── Word-wrap group name to compute card height ──
        const cardW = 360;
        const nameFont = 'bold 17px Segoe UI, sans-serif';
        ctx.font = nameFont;
        const maxNameW = cardW - 60;
        const nameWords = groupName.split(' ');
        const nameLines = [];
        let currentLine = nameWords[0] || '';
        for (let w = 1; w < nameWords.length; w++) {
          const test = currentLine + ' ' + nameWords[w];
          if (ctx.measureText(test).width > maxNameW) {
            nameLines.push(currentLine);
            currentLine = nameWords[w];
          } else {
            currentLine = test;
          }
        }
        nameLines.push(currentLine);
        const lineH = 22;
        const nameBlockH = nameLines.length * lineH;

        // Dynamic height: base + extra lines
        const cardH = 170 + (nameLines.length - 1) * lineH;
        const cx = center.x;
        const cy = center.y;
        const cardX = cx - cardW / 2;
        const cardY = cy - cardH / 2;

        // ── Shadow ──
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 6;

        // ── Card background ──
        const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
        cardGrad.addColorStop(0, bgSecondary);
        cardGrad.addColorStop(1, bgPrimary);
        ctx.fillStyle = cardGrad;
        ctx.strokeStyle = borderLight;
        ctx.lineWidth = 1;
        roundRect(ctx, cardX, cardY, cardW, cardH, 14);
        ctx.fill();
        ctx.stroke();

        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;

        // ── Status dot ──
        const dotRadius = 5;
        const dotX = cardX + cardW - 22;
        const dotCY = cardY + 24;
        ctx.beginPath();
        ctx.arc(dotX, dotCY, dotRadius, 0, Math.PI * 2);
        ctx.fillStyle = dominantColor;
        ctx.fill();

        // ── Group name (multi-line) ──
        ctx.font = nameFont;
        ctx.fillStyle = textPrimary;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const nameStartY = cardY + 18;
        nameLines.forEach((line, i) => {
          ctx.fillText(line, cx, nameStartY + i * lineH);
        });

        // ── Separator ──
        const sepY = nameStartY + nameBlockH + 10;
        ctx.beginPath();
        ctx.moveTo(cardX + 24, sepY);
        ctx.lineTo(cardX + cardW - 24, sepY);
        ctx.strokeStyle = borderSubtle;
        ctx.lineWidth = 1;
        ctx.stroke();

        // ── Task count ──
        ctx.font = '13px Segoe UI, sans-serif';
        ctx.fillStyle = textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${tasksSummary.taskCount} משימות`, cx, sepY + 10);

        // ── Progress bar ──
        const progress = tasksSummary.totalSubtasks > 0
          ? Math.round((tasksSummary.completedSubtasks / tasksSummary.totalSubtasks) * 100)
          : 0;
        const barW = cardW - 80;
        const barH = 8;
        const barX = cx - barW / 2;
        const barY = sepY + 34;

        ctx.fillStyle = borderSubtle;
        roundRect(ctx, barX, barY, barW, barH, 4);
        ctx.fill();

        if (progress > 0) {
          ctx.fillStyle = dominantColor;
          roundRect(ctx, barX, barY, (barW * progress) / 100, barH, 4);
          ctx.fill();
        }

        // Progress %
        ctx.font = 'bold 12px Segoe UI';
        ctx.fillStyle = textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${progress}%`, cx, barY + 14);

        // ── Bottom row ──
        const bottomY = cardY + cardH - 18;

        // Expand hint
        ctx.font = '11px Segoe UI';
        ctx.fillStyle = textDim;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('דאבל-קליק לפתיחה', cx + 40, bottomY);

        // Edit button (bottom-left)
        const isHovered = hoveredEditBtnKeyRef.current === collapsedEntry.key;
        ctx.font = '11px Segoe UI, sans-serif';
        const editLabel = '✎ עריכת שם';
        const editLabelW = ctx.measureText(editLabel).width;
        const btnPadX = 12;
        const btnW = editLabelW + btnPadX * 2;
        const btnH = 24;
        const btnX = cardX + 14;
        const btnBotY = bottomY - btnH / 2;

        ctx.beginPath();
        roundRect(ctx, btnX, btnBotY, btnW, btnH, 6);
        if (isHovered) {
          ctx.fillStyle = 'rgba(59, 130, 246, 0.18)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
        } else {
          ctx.fillStyle = borderSubtle;
          ctx.fill();
          ctx.strokeStyle = borderLight;
        }
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = isHovered ? (getCSSVar('--primary-light') || '#60a5fa') : textDim;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(editLabel, btnX + btnW / 2, btnBotY + btnH / 2);

        ctx.restore();

        collapsedCardBoxesRef.current.push({
          clusterKey: collapsedEntry.key,
          rect: { minX: cardX, minY: cardY, maxX: cardX + cardW, maxY: cardY + cardH },
          editBtnRect: { minX: btnX - 2, minY: btnBotY - 2, maxX: btnX + btnW + 2, maxY: btnBotY + btnH + 2 },
          groupName,
          nodeIds: collapsedEntry.nodeIds,
        });
        return; // Skip normal drawing
      }

      // ── EXPANDED GROUP ──
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      let hasVisibleNodes = false;
      cluster.forEach((id) => {
        if (positions[id]) {
          hasVisibleNodes = true;
          minX = Math.min(minX, positions[id].x - 130);
          maxX = Math.max(maxX, positions[id].x + 130);
          minY = Math.min(minY, positions[id].y - 80);
          maxY = Math.max(maxY, positions[id].y + 80);
        }
      });
      if (!hasVisibleNodes) return;

      const padding = 20;
      const rect = {
        minX: minX - padding, minY: minY - padding,
        maxX: maxX + padding, maxY: maxY + padding,
      };
      clusterBoxesRef.current.push({ nodeIds: cluster, rect });

      // Draw dashed background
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

      // Get group name from tasks
      const clusterTasks = cluster
        .map((id) => tasksRef.current.find((t) => t._id === id))
        .filter(Boolean);
      const groupName = clusterTasks.find((t) => t.groupName)?.groupName || '';

      const labelX = (rect.minX + rect.maxX) / 2;
      const labelY = rect.minY - 8;

      if (groupName) {
        // Draw group name with pill background
        ctx.save();
        ctx.font = 'bold 15px Segoe UI, sans-serif';
        const nameW = ctx.measureText(groupName).width;
        const pillW = nameW + 28;
        const pillH = 26;
        const pillX = labelX - pillW / 2;
        const pillY = labelY - pillH - 2;

        // Pill background
        ctx.fillStyle = style.fill;
        ctx.strokeStyle = style.border;
        ctx.lineWidth = 1;
        roundRect(ctx, pillX, pillY, pillW, pillH, 13);
        ctx.fill();
        ctx.stroke();

        // Group name text
        ctx.fillStyle = style.solid;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(groupName, labelX, pillY + pillH / 2);

        groupLabelBoxesRef.current.push({
          rect: { minX: pillX, minY: pillY, maxX: pillX + pillW, maxY: pillY + pillH },
          groupName,
          nodeIds: cluster,
        });

        // Collapse button (small circle with minus)
        const btnX = rect.maxX - 14;
        const btnY = rect.minY + 14;
        ctx.beginPath();
        ctx.arc(btnX, btnY, 11, 0, 2 * Math.PI);
        ctx.fillStyle = style.border;
        ctx.fill();
        ctx.strokeStyle = getCSSVar('--text-primary') || '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(btnX - 4, btnY);
        ctx.lineTo(btnX + 4, btnY);
        ctx.stroke();
        ctx.restore();
      } else {
        // Draw "click to name" hint with pill style
        ctx.save();
        ctx.font = '13px Segoe UI, sans-serif';
        const hintText = 'לחץ לשם הקבוצה';
        const hintW = ctx.measureText(hintText).width + 28;
        const hintH = 24;
        const hintX = labelX - hintW / 2;
        const hintY = labelY - hintH - 2;

        // Dashed pill background
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = getCSSVar('--text-dim') || 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 1;
        roundRect(ctx, hintX, hintY, hintW, hintH, 12);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = getCSSVar('--text-dim') || 'rgba(148, 163, 184, 0.5)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hintText, labelX, hintY + hintH / 2);

        groupLabelBoxesRef.current.push({
          rect: { minX: hintX, minY: hintY, maxX: hintX + hintW, maxY: hintY + hintH },
          groupName: '',
          nodeIds: cluster,
        });
        ctx.restore();
      }
    });

    // ── ANIMATION OVERLAYS (fading/scaling cards) ──
    animationsRef.current.forEach((anim) => {
      const now = performance.now();
      const rawProgress = Math.min((now - anim.startTime) / anim.duration, 1);

      let cardOpacity, cardScale;
      if (anim.type === 'collapse') {
        const fadeProgress = Math.max(0, (rawProgress - 0.5) * 2);
        cardOpacity = fadeProgress;
        cardScale = 0.8 + 0.2 * fadeProgress;
      } else {
        const fadeProgress = Math.min(1, rawProgress * 2);
        cardOpacity = 1 - fadeProgress;
        cardScale = 1 - 0.2 * fadeProgress;
      }

      if (cardOpacity <= 0.01) return;

      const { center, groupName, tasksSummary } = anim;
      const s = cardScale;
      ctx.save();
      ctx.globalAlpha = cardOpacity;

      const textPrimary = getCSSVar('--text-primary') || '#f8fafc';
      const textMuted = getCSSVar('--text-muted') || '#94a3b8';
      const borderSubtle = getCSSVar('--border-subtle') || 'rgba(255,255,255,0.06)';
      const borderLight = getCSSVar('--border-light') || 'rgba(255,255,255,0.1)';

      // Word-wrap name
      const nameFont = `bold ${Math.round(17 * s)}px Segoe UI, sans-serif`;
      ctx.font = nameFont;
      const baseCardW = 360;
      const maxNameW = (baseCardW - 60) * s;
      const nameWords = groupName.split(' ');
      const nameLines = [];
      let curLine = nameWords[0] || '';
      for (let w = 1; w < nameWords.length; w++) {
        const test = curLine + ' ' + nameWords[w];
        if (ctx.measureText(test).width > maxNameW) {
          nameLines.push(curLine);
          curLine = nameWords[w];
        } else {
          curLine = test;
        }
      }
      nameLines.push(curLine);
      const lineH = 22 * s;
      const nameBlockH = nameLines.length * lineH;
      const cardW = baseCardW * s;
      const cardH = (170 + (nameLines.length - 1) * 22) * s;
      const cx = center.x;
      const cy = center.y;
      const cardX = cx - cardW / 2;
      const cardY = cy - cardH / 2;

      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 6;

      const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
      cardGrad.addColorStop(0, getCSSVar('--bg-secondary') || '#1e293b');
      cardGrad.addColorStop(1, getCSSVar('--bg-primary') || '#0f172a');
      ctx.fillStyle = cardGrad;
      ctx.strokeStyle = borderLight;
      ctx.lineWidth = 1;
      roundRect(ctx, cardX, cardY, cardW, cardH, 14 * s);
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      // Group name
      ctx.font = nameFont;
      ctx.fillStyle = textPrimary;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const nameStartY = cardY + 18 * s;
      nameLines.forEach((line, i) => {
        ctx.fillText(line, cx, nameStartY + i * lineH);
      });

      // Separator
      const sepY = nameStartY + nameBlockH + 10 * s;
      ctx.beginPath();
      ctx.moveTo(cardX + 24 * s, sepY);
      ctx.lineTo(cardX + cardW - 24 * s, sepY);
      ctx.strokeStyle = borderSubtle;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Task count
      ctx.font = `${Math.round(13 * s)}px Segoe UI, sans-serif`;
      ctx.fillStyle = textMuted;
      ctx.textBaseline = 'top';
      ctx.fillText(`${tasksSummary.taskCount} משימות`, cx, sepY + 10 * s);

      // Progress bar
      const progress = tasksSummary.totalSubtasks > 0
        ? Math.round((tasksSummary.completedSubtasks / tasksSummary.totalSubtasks) * 100)
        : 0;
      const barW = cardW - 80 * s;
      const barH = 8 * s;
      const barX = cx - barW / 2;
      const barY = sepY + 34 * s;

      ctx.fillStyle = borderSubtle;
      roundRect(ctx, barX, barY, barW, barH, 4 * s);
      ctx.fill();

      if (progress > 0) {
        ctx.fillStyle = tasksSummary.dominantColor;
        roundRect(ctx, barX, barY, (barW * progress) / 100, barH, 4 * s);
        ctx.fill();
      }

      ctx.font = `bold ${Math.round(12 * s)}px Segoe UI`;
      ctx.fillStyle = textMuted;
      ctx.fillText(`${progress}%`, cx, barY + 14 * s);

      ctx.restore();
    });
  }, []);

  // ============================================================
  // ONE-TIME INIT: create the network, attach events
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
        ctx.strokeStyle = getCSSVar('--text-secondary') || 'rgba(255, 255, 255, 0.8)';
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

    const cardDrag = collapsedCardDragRef.current;

    const onMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      interaction.dragPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };

      if (!interaction.isDragging && !groupDrag.active && !cardDrag.active) {
        const canvasPos = network.DOMtoCanvas(interaction.dragPos);
        // Check collapsed card hover
        const overCard = collapsedCardBoxesRef.current.some(
          (c) =>
            canvasPos.x >= c.rect.minX && canvasPos.x <= c.rect.maxX &&
            canvasPos.y >= c.rect.minY && canvasPos.y <= c.rect.maxY
        );
        // Check cluster hover
        const overCluster = clusterBoxesRef.current.some(
          (c) =>
            canvasPos.x >= c.rect.minX && canvasPos.x <= c.rect.maxX &&
            canvasPos.y >= c.rect.minY && canvasPos.y <= c.rect.maxY
        );

        // Check edit button hover on collapsed cards
        const hoveredEditCard = collapsedCardBoxesRef.current.find(
          (c) =>
            c.editBtnRect &&
            canvasPos.x >= c.editBtnRect.minX && canvasPos.x <= c.editBtnRect.maxX &&
            canvasPos.y >= c.editBtnRect.minY && canvasPos.y <= c.editBtnRect.maxY
        );
        const newHoveredKey = hoveredEditCard ? hoveredEditCard.clusterKey : null;
        if (newHoveredKey !== hoveredEditBtnKeyRef.current) {
          hoveredEditBtnKeyRef.current = newHoveredKey;
          network.redraw();
        }

        if (hoveredEditCard) container.style.cursor = 'pointer';
        else if (overCard) container.style.cursor = 'grab';
        else if (overCluster) container.style.cursor = 'grab';
        else container.style.cursor = 'default';
      }

      // Collapsed card dragging
      if (cardDrag.clusterKey && !cardDrag.active) {
        const canvasPos = network.DOMtoCanvas(interaction.dragPos);
        const dx = canvasPos.x - cardDrag.startPointerCanvas.x;
        const dy = canvasPos.y - cardDrag.startPointerCanvas.y;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
          cardDrag.active = true;
          cardDrag.moved = true;
          network.setOptions({ interaction: { dragView: false } });
          container.style.cursor = 'grabbing';
        }
      }
      if (cardDrag.active) {
        const canvasPos = network.DOMtoCanvas(interaction.dragPos);
        const dx = canvasPos.x - cardDrag.startPointerCanvas.x;
        const dy = canvasPos.y - cardDrag.startPointerCanvas.y;
        const collapsed = collapsedGroupsRef.current.get(cardDrag.clusterKey);
        if (collapsed) {
          collapsed.center = {
            x: cardDrag.startCenter.x + dx,
            y: cardDrag.startCenter.y + dy,
          };
        }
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
      const containerRect = container.getBoundingClientRect();
      const pointer = { x: e.clientX - containerRect.left, y: e.clientY - containerRect.top };

      // Left click: check group label and collapse button clicks
      if (e.button === 0) {
        const canvasPos = network.DOMtoCanvas(pointer);

        // Check collapsed card click (edit button, drag, or single-click)
        const hitCard = collapsedCardBoxesRef.current.find(
          (c) =>
            canvasPos.x >= c.rect.minX && canvasPos.x <= c.rect.maxX &&
            canvasPos.y >= c.rect.minY && canvasPos.y <= c.rect.maxY
        );
        if (hitCard) {
          // Check edit button click first
          if (hitCard.editBtnRect &&
            canvasPos.x >= hitCard.editBtnRect.minX && canvasPos.x <= hitCard.editBtnRect.maxX &&
            canvasPos.y >= hitCard.editBtnRect.minY && canvasPos.y <= hitCard.editBtnRect.maxY
          ) {
            const collapsed = collapsedGroupsRef.current.get(hitCard.clusterKey);
            if (collapsed) {
              callbacksRef.current.onGroupLabelClick?.({
                nodeIds: hitCard.nodeIds,
                currentName: hitCard.groupName,
              });
            }
            return;
          }
          const collapsed = collapsedGroupsRef.current.get(hitCard.clusterKey);
          if (collapsed) {
            cardDrag.clusterKey = hitCard.clusterKey;
            cardDrag.startPointerCanvas = { ...canvasPos };
            cardDrag.startCenter = { ...collapsed.center };
            cardDrag.active = false;
            cardDrag.moved = false;
          }
          return;
        }

        // Check collapse button click (top-right of named group)
        for (const box of clusterBoxesRef.current) {
          const btnX = box.rect.maxX - 14;
          const btnY = box.rect.minY + 14;
          const dist = Math.sqrt((canvasPos.x - btnX) ** 2 + (canvasPos.y - btnY) ** 2);
          if (dist <= 14) {
            const clusterTasks = box.nodeIds
              .map((id) => tasksRef.current.find((t) => t._id === id))
              .filter(Boolean);
            const groupName = clusterTasks.find((t) => t.groupName)?.groupName || '';
            if (groupName) {
              const clusterKey = box.nodeIds.slice().sort().join(',');
              collapseGroup(clusterKey, groupName, box.nodeIds);
              e.stopPropagation();
              return;
            }
          }
        }
      }

      if (e.button === 2) {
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
      // Collapsed card drag end or click
      if (e.button === 0 && cardDrag.clusterKey) {
        const wasDragged = cardDrag.moved;
        const draggedKey = cardDrag.clusterKey;

        if (wasDragged) {
          // Finalize drag — update node positions for the new center
          const collapsed = collapsedGroupsRef.current.get(draggedKey);
          if (collapsed) {
            const dx = collapsed.center.x - cardDrag.startCenter.x;
            const dy = collapsed.center.y - cardDrag.startCenter.y;
            if (collapsed.originalPositions) {
              const updates = [];
              Object.keys(collapsed.originalPositions).forEach((id) => {
                collapsed.originalPositions[id].x += dx;
                collapsed.originalPositions[id].y += dy;
                updates.push({ id, x: collapsed.originalPositions[id].x, y: collapsed.originalPositions[id].y });
              });
              // Move hidden nodes to new positions
              nodesRef.current?.update(collapsed.nodeIds.map((id) => ({
                id,
                x: collapsed.originalPositions[id]?.x,
                y: collapsed.originalPositions[id]?.y,
              })));
              callbacksRef.current.onBulkPositionUpdate?.(updates);
            }
          }
          network.setOptions({ interaction: { dragView: true } });
          container.style.cursor = 'grab';
        }

        cardDrag.clusterKey = null;
        cardDrag.active = false;
        cardDrag.moved = false;
        network.redraw();
        return;
      }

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
        const cRect = container.getBoundingClientRect();
        const endNodeId = network.getNodeAt({ x: e.clientX - cRect.left, y: e.clientY - cRect.top });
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
        const edgeId = network.getEdgeAt({ x: e.clientX - container.getBoundingClientRect().left, y: e.clientY - container.getBoundingClientRect().top });
        if (edgeId) callbacksRef.current.onEdgeRightClick?.(edgeId, e.clientX, e.clientY);
      }
      return false;
    };

    const onKeyDown = (e) => {
      // Skip when user is typing in an input/textarea
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // Delete key
      if (e.key === 'Delete') {
        const selectedIds = network.getSelectedNodes();
        if (selectedIds.length === 0) return;
        e.preventDefault();
        callbacksRef.current.onDeleteTasks?.(selectedIds);
        return;
      }

      if (!(e.ctrlKey || e.metaKey)) return;
      const code = e.code;
      if (code !== 'KeyC' && code !== 'KeyX' && code !== 'KeyV') return;

      const selectedIds = network.getSelectedNodes();

      if (code === 'KeyC' || code === 'KeyX') {
        if (selectedIds.length === 0) return;
        const selectedTasks = selectedIds
          .map((id) => tasksRef.current.find((t) => t._id === id))
          .filter(Boolean);
        if (selectedTasks.length === 0) return;
        e.preventDefault();

        const positions = network.getPositions(selectedIds);
        clipboardRef.current = selectedTasks.map((t) => ({
          name: t.name,
          status: t.status,
          description: t.description || '',
          deadline: t.deadline,
          startDate: t.startDate,
          endDate: t.endDate,
          subtasks: (t.subtasks || []).map((s) => ({ name: s.name, description: s.description || '', isCompleted: s.isCompleted })),
          shape: t.shape || 'box',
          estimatedHours: t.estimatedHours || 0,
          groupName: t.groupName || '',
          position: positions[t._id] || t.position || { x: 0, y: 0 },
        }));
      }

      if (code === 'KeyV') {
        if (clipboardRef.current.length === 0) return;
        e.preventDefault();
        const viewCenter = network.getViewPosition();
        callbacksRef.current.onPasteTasks?.(clipboardRef.current, viewCenter);
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    container.addEventListener('mousemove', onMouseMove);
    container.addEventListener('mousedown', onMouseDown);
    container.addEventListener('mouseup', onMouseUp);
    container.addEventListener('contextmenu', onContextMenu);

    network.on('doubleClick', (params) => {
      // Node double-click → edit modal
      if (params.nodes.length > 0) {
        callbacksRef.current.onDoubleClick?.(params.nodes[0]);
        return;
      }

      const canvasPos = network.DOMtoCanvas({
        x: params.pointer.DOM.x,
        y: params.pointer.DOM.y,
      });

      // Collapsed card double-click → expand (cancel single-click timer)
      const hitCard = collapsedCardBoxesRef.current.find(
        (c) =>
          canvasPos.x >= c.rect.minX && canvasPos.x <= c.rect.maxX &&
          canvasPos.y >= c.rect.minY && canvasPos.y <= c.rect.maxY
      );
      if (hitCard) {
        if (clickTimerRef.current) {
          clearTimeout(clickTimerRef.current);
          clickTimerRef.current = null;
        }
        expandGroup(hitCard.clusterKey);
        return;
      }

      // Group name label double-click → edit name
      const hitLabel = groupLabelBoxesRef.current.find(
        (lb) =>
          canvasPos.x >= lb.rect.minX && canvasPos.x <= lb.rect.maxX &&
          canvasPos.y >= lb.rect.minY && canvasPos.y <= lb.rect.maxY
      );
      if (hitLabel) {
        callbacksRef.current.onGroupLabelClick?.({
          nodeIds: hitLabel.nodeIds,
          currentName: hitLabel.groupName,
        });
        return;
      }

      // Group background double-click → collapse (if named) or trigger naming
      const hitGroup = clusterBoxesRef.current.find(
        (c) =>
          canvasPos.x >= c.rect.minX && canvasPos.x <= c.rect.maxX &&
          canvasPos.y >= c.rect.minY && canvasPos.y <= c.rect.maxY
      );
      if (hitGroup) {
        const clusterTasks = hitGroup.nodeIds
          .map((id) => tasksRef.current.find((t) => t._id === id))
          .filter(Boolean);
        const groupName = clusterTasks.find((t) => t.groupName)?.groupName || '';
        if (groupName) {
          const clusterKey = hitGroup.nodeIds.slice().sort().join(',');
          collapseGroup(clusterKey, groupName, hitGroup.nodeIds);
        } else {
          // Unnamed group → trigger naming
          callbacksRef.current.onGroupLabelClick?.({
            nodeIds: hitGroup.nodeIds,
            currentName: '',
          });
        }
      }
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
      if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
      container.removeEventListener('mousemove', onMouseMove);
      container.removeEventListener('mousedown', onMouseDown);
      container.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('keydown', onKeyDown, true);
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

    // Build set of hidden node IDs from collapsed groups
    const hiddenIds = new Set();
    collapsedGroupsRef.current.forEach((collapsed) => {
      collapsed.nodeIds.forEach((id) => hiddenIds.add(id));
    });

    // --- Sync nodes ---
    const currentNodeIds = new Set(nodes.getIds());
    const newNodeIds = new Set(tasks.map((t) => t._id));

    currentNodeIds.forEach((id) => {
      if (!newNodeIds.has(id)) nodes.remove(id);
    });

    const isFirstLoad = currentNodeIds.size === 0 && tasks.length > 0;
    tasks.forEach((t) => {
      const isHidden = hiddenIds.has(t._id);
      const nodeData = {
        id: t._id,
        label: ' ',
        title: buildTooltipHTML(t),
        hidden: isHidden,
        shape: 'custom',
        ctxRenderer: ({ ctx, x, y, state: { selected, hover } }) => {
          const currentTask = tasksRef.current.find((task) => task._id === t._id) || t;
          return drawCustomNode(ctx, x, y, selected, hover, currentTask);
        },
      };

      if (!currentNodeIds.has(t._id)) {
        nodes.add({ ...nodeData, x: t.position?.x || 0, y: t.position?.y || 0 });
      } else {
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

    currentEdgeIds.forEach((id) => {
      if (!newEdgesMap.has(id)) edges.remove(id);
    });

    newEdgesMap.forEach((val, id) => {
      if (!currentEdgeIds.has(id)) {
        edges.add({
          id,
          from: val.from,
          to: val.to,
          arrows: 'to',
          color: { color: getCSSVar('--text-muted') || '#94a3b8' },
          width: 2,
          smooth: { enabled: true, type: 'continuous' },
        });
      }
    });

    if (isFirstLoad && networkRef.current) {
      networkRef.current.fit({ animation: false });
    }
  }, [tasks, buildTooltipHTML]);

  // Auto layout
  const autoLayout = useCallback(() => {
    const network = networkRef.current;
    if (!network) return;

    const currentScale = network.getScale();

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

      // Add vertical spacing between groups
      const edges = edgesRef.current;
      const nodeIds = Object.keys(positions);
      if (edges && nodeIds.length > 0) {
        const adj = {};
        nodeIds.forEach((id) => (adj[id] = []));
        edges.get().forEach((e) => {
          if (adj[e.from]) adj[e.from].push(e.to);
          if (adj[e.to]) adj[e.to].push(e.from);
        });
        const visited = new Set();
        const clusters = [];
        nodeIds.forEach((id) => {
          if (visited.has(id)) return;
          const cluster = [];
          const queue = [id];
          visited.add(id);
          while (queue.length > 0) {
            const curr = queue.shift();
            cluster.push(curr);
            (adj[curr] || []).forEach((nb) => {
              if (!visited.has(nb)) {
                visited.add(nb);
                queue.push(nb);
              }
            });
          }
          if (cluster.length >= 2) clusters.push(cluster);
        });

        if (clusters.length > 1) {
          const nodePadding = 90;
          const clusterData = clusters.map((c) => {
            const ys = c.map((id) => positions[id].y);
            const minY = Math.min(...ys) - nodePadding;
            const maxY = Math.max(...ys) + nodePadding;
            const avgY = (minY + maxY) / 2;
            return { nodeIds: c, minY, maxY, avgY };
          });
          clusterData.sort((a, b) => a.avgY - b.avgY);

          const groupGap = 120;
          let currentBottom = clusterData[0].maxY;
          for (let i = 1; i < clusterData.length; i++) {
            const gap = clusterData[i].minY - currentBottom;
            if (gap < groupGap) {
              const shift = groupGap - gap;
              clusterData[i].nodeIds.forEach((id) => {
                positions[id].y += shift;
              });
              clusterData[i].minY += shift;
              clusterData[i].maxY += shift;
            }
            currentBottom = clusterData[i].maxY;
          }
        }
      }

      const updates = Object.entries(positions).map(([id, pos]) => ({
        id,
        x: pos.x,
        y: pos.y,
      }));

      network.setOptions(originalOptions);

      nodesRef.current?.update(updates.map((u) => ({
        id: u.id, x: u.x, y: u.y, fixed: { x: false, y: false },
      })));

      const allPositions = Object.values(positions);
      if (allPositions.length > 0) {
        const centerX = allPositions.reduce((s, p) => s + p.x, 0) / allPositions.length;
        const centerY = allPositions.reduce((s, p) => s + p.y, 0) / allPositions.length;
        network.moveTo({ position: { x: centerX, y: centerY }, scale: currentScale });
      } else {
        network.fit();
      }

      callbacksRef.current.onBulkPositionUpdate?.(updates);
    }, 1000);
  }, []);

  const setHoverEnabled = useCallback((enabled) => {
    if (!networkRef.current) return;
    networkRef.current.setOptions({ interaction: { hover: enabled } });
    if (!enabled) {
      const tooltip = containerRef.current?.querySelector('.vis-tooltip');
      if (tooltip) tooltip.style.visibility = 'hidden';
    }
  }, []);

  return { containerRef, autoLayout, setHoverEnabled, collapseGroup, expandGroup };
}
