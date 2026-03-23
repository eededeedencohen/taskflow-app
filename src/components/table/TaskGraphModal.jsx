import { useEffect, useRef, useMemo } from 'react';
import { Network, DataSet } from 'vis-network/standalone';
import { useTasks } from '../../hooks/useTasks';
import drawCustomNode from '../graph/drawCustomNode';
import styles from './TaskGraphModal.module.css';

const STATUS_COLORS = {
  Completed: '#22c55e',
  'In Progress': '#f97316',
  Stuck: '#ef4444',
  Pending: '#6366f1',
};

function getCSSVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function rrect(ctx, rx, ry, rw, rh, r) {
  ctx.beginPath();
  ctx.moveTo(rx + r, ry);
  ctx.lineTo(rx + rw - r, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
  ctx.lineTo(rx + rw, ry + rh - r);
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
  ctx.lineTo(rx + r, ry + rh);
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
  ctx.lineTo(rx, ry + r);
  ctx.quadraticCurveTo(rx, ry, rx + r, ry);
  ctx.closePath();
}

function drawFocusedNode(ctx, x, y, selected, hover, task) {
  const w = 240;
  const h = 140;
  const color = STATUS_COLORS[task.status] || '#6366f1';

  // Outer glow
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 30;
  ctx.fillStyle = 'rgba(0,0,0,0.01)';
  rrect(ctx, x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 16);
  ctx.fill();
  ctx.restore();

  // Dashed ring
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 4]);
  rrect(ctx, x - w / 2 - 7, y - h / 2 - 7, w + 14, h + 14, 18);
  ctx.stroke();
  ctx.setLineDash([]);

  // Draw the normal node on top
  drawCustomNode(ctx, x, y, selected, hover, task);
}

const STATUS_LABELS = {
  Completed: 'הושלם',
  'In Progress': 'בביצוע',
  Stuck: 'תקוע',
  Pending: 'ממתין',
};

function buildTooltip(task) {
  const subs = task.subtasks || [];
  const color = STATUS_COLORS[task.status] || '#6366f1';
  const label = STATUS_LABELS[task.status] || task.status;

  let html = '<div style="padding:12px 14px;direction:rtl;text-align:right;">';
  html += `<div style="font-weight:700;font-size:14px;margin-bottom:6px;">${task.name}</div>`;
  html += `<div style="display:inline-flex;align-items:center;gap:5px;margin-bottom:8px;font-size:12px;color:${color};"><span style="width:7px;height:7px;border-radius:50%;background:${color};display:inline-block;"></span>${label}</div>`;

  if (task.description) {
    html += `<div style="font-size:12px;color:#94a3b8;margin-bottom:8px;line-height:1.4;">${task.description}</div>`;
  }

  if (subs.length > 0) {
    const done = subs.filter((s) => s.isCompleted).length;
    html += `<div style="font-size:11px;color:#64748b;margin-bottom:6px;font-weight:600;">תתי-משימות (${done}/${subs.length})</div>`;
    subs.forEach((s) => {
      const c = s.isCompleted ? '#4ade80' : '#94a3b8';
      const icon = s.isCompleted ? '✓' : '○';
      const strike = s.isCompleted ? 'text-decoration:line-through;color:#64748b;' : 'color:#e2e8f0;';
      html += '<div style="display:flex;align-items:center;gap:6px;margin:3px 0;font-size:12px;">';
      html += `<span style="color:${c};font-size:11px;flex-shrink:0;">${icon}</span>`;
      html += `<span style="${strike}">${s.name}</span></div>`;
    });
  }
  html += '</div>';

  const el = document.createElement('div');
  el.innerHTML = html;
  return el;
}

export default function TaskGraphModal({ taskId, onClose }) {
  const { tasks, openModal } = useTasks();
  const containerRef = useRef(null);
  const networkRef = useRef(null);

  // BFS to find all connected tasks
  const connectedIds = useMemo(() => {
    const adj = {};
    tasks.forEach((t) => (adj[t._id] = []));
    tasks.forEach((t) => {
      (t.dependencies || []).forEach((d) => {
        const depId = typeof d === 'object' ? d._id : d;
        if (adj[t._id]) adj[t._id].push(depId);
        if (adj[depId]) adj[depId].push(t._id);
      });
    });
    const visited = new Set();
    const queue = [taskId];
    visited.add(taskId);
    while (queue.length > 0) {
      const u = queue.shift();
      if (adj[u]) {
        adj[u].forEach((v) => {
          if (!visited.has(v)) {
            visited.add(v);
            queue.push(v);
          }
        });
      }
    }
    return visited;
  }, [tasks, taskId]);

  const connectedTasks = useMemo(
    () => tasks.filter((t) => connectedIds.has(t._id)),
    [tasks, connectedIds]
  );

  useEffect(() => {
    if (!containerRef.current || connectedTasks.length === 0) return;

    const nodesDS = new DataSet(
      connectedTasks.map((t) => {
        const isFocused = t._id === taskId;
        return {
          id: t._id,
          title: buildTooltip(t),
          shape: 'custom',
          ctxRenderer: ({ ctx, x, y, state: { selected, hover } }) => {
            if (isFocused) {
              drawFocusedNode(ctx, x, y, selected, hover, t);
            } else {
              drawCustomNode(ctx, x, y, selected, hover, t);
            }
            return { drawNode() {}, nodeDimensions: { width: 240, height: 140 } };
          },
        };
      })
    );

    const edgesDS = new DataSet();
    const nodeIdSet = new Set(connectedTasks.map((t) => t._id));
    connectedTasks.forEach((t) => {
      (t.dependencies || []).forEach((d) => {
        const depId = typeof d === 'object' ? d._id : d;
        if (nodeIdSet.has(depId)) {
          const color = STATUS_COLORS[t.status] || '#6366f1';
          edgesDS.add({
            id: `${depId}-${t._id}`,
            from: depId,
            to: t._id,
            arrows: { to: { enabled: true, scaleFactor: 0.8, type: 'arrow' } },
            color: { color, opacity: 0.7, highlight: color, hover: color },
            width: 2.5,
            smooth: { type: 'cubicBezier', forceDirection: 'vertical', roundness: 0.4 },
          });
        }
      });
    });

    const network = new Network(
      containerRef.current,
      { nodes: nodesDS, edges: edgesDS },
      {
        physics: { enabled: false },
        interaction: {
          hover: true,
          zoomView: true,
          dragView: true,
          dragNodes: true,
          keyboard: false,
          tooltipDelay: 200,
        },
        layout: {
          hierarchical: {
            enabled: true,
            direction: 'UD',
            sortMethod: 'directed',
            levelSeparation: 200,
            nodeSpacing: 280,
          },
        },
      }
    );
    networkRef.current = network;

    // Draw subtle grid on background
    network.on('beforeDrawing', (ctx) => {
      const dotColor = getCSSVar('--border-subtle') || 'rgba(255,255,255,0.06)';
      ctx.fillStyle = dotColor;
      const { clientWidth: vw, clientHeight: vh } = containerRef.current;
      const topLeft = network.DOMtoCanvas({ x: 0, y: 0 });
      const bottomRight = network.DOMtoCanvas({ x: vw, y: vh });
      const spacing = 40;
      const startX = Math.floor(topLeft.x / spacing) * spacing;
      const startY = Math.floor(topLeft.y / spacing) * spacing;
      for (let gx = startX; gx < bottomRight.x; gx += spacing) {
        for (let gy = startY; gy < bottomRight.y; gy += spacing) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    network.on('doubleClick', (params) => {
      if (params.nodes && params.nodes.length > 0) {
        openModal(params.nodes[0]);
      }
    });

    setTimeout(() => network.fit({ animation: { duration: 400, easingFunction: 'easeOutCubic' } }), 150);

    return () => {
      network.destroy();
      networkRef.current = null;
    };
  }, [connectedTasks, taskId]);

  const focusTask = tasks.find((t) => t._id === taskId);
  const focusColor = STATUS_COLORS[focusTask?.status] || '#6366f1';

  // Hex to rgb for rgba()
  const hexToRgb = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `${r},${g},${b}`;
  };
  const focusRgb = hexToRgb(focusColor);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerIcon} style={{ background: `rgba(${focusRgb}, 0.15)`, color: focusColor }}>
            <i className="fas fa-project-diagram" />
          </div>
          <div className={styles.headerContent}>
            <span className={styles.headerTitle}>
              גרף קשור
            </span>
            <span className={styles.headerSubtitle}>
              {focusTask?.name || ''}
            </span>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <i className="fas fa-times" />
          </button>
        </div>
        <div className={styles.body}>
          <div ref={containerRef} className={styles.graphContainer} />
        </div>
        <div className={styles.footer}>
          <span className={styles.taskCount}>
            <i className="fas fa-sitemap" /> {connectedTasks.length} משימות מקושרות
          </span>
          <span className={styles.footerHint}>
            גלילה לזום | גרירה לניווט
          </span>
        </div>
      </div>
    </div>
  );
}
