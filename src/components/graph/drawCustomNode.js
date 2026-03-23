/**
 * Custom Canvas node renderer for vis-network.
 * Reads theme colors from CSS variables for theme support.
 */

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

export default function drawCustomNode(ctx, x, y, selected, hover, task) {
  const width = 240;
  const height = 140;

  // Read theme colors from CSS variables
  const nodeBg = getCSSVar('--bg-primary') || '#0f172a';
  const textPrimary = getCSSVar('--text-primary') || '#ffffff';
  const textMuted = getCSSVar('--text-muted') || '#94a3b8';
  const textTertiary = getCSSVar('--text-tertiary') || '#cbd5e1';

  // Calculate progress
  const subs = task.subtasks || [];
  const total = subs.length;
  const done = subs.filter((s) => s.isCompleted).length;
  const progress = total > 0 ? Math.round((done / total) * 100) : 0;

  // Calculate days to deadline
  let daysText = '';
  let dateText = '';
  if (task.deadline) {
    const deadline = new Date(task.deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    deadline.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));

    dateText = deadline.toLocaleDateString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

    if (diffDays < 0) daysText = `איחור ${Math.abs(diffDays)}`;
    else if (diffDays === 0) daysText = 'היום';
    else if (diffDays === 1) daysText = 'מחר';
    else daysText = `עוד ${diffDays}`;
  }

  // Colors by status
  let borderColor, progressColor;
  switch (task.status) {
    case 'Completed':
      borderColor = '#22c55e';
      progressColor = '#22c55e';
      break;
    case 'In Progress':
      borderColor = '#f97316';
      progressColor = '#f97316';
      break;
    case 'Stuck':
      borderColor = '#ef4444';
      progressColor = '#ef4444';
      break;
    default:
      borderColor = '#6366f1';
      progressColor = '#6366f1';
  }

  // Shadow
  if (!selected) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetY = 5;
  }

  // Background
  ctx.fillStyle = nodeBg;
  ctx.strokeStyle = selected ? textPrimary : borderColor;
  ctx.lineWidth = selected ? 3 : 2;
  roundRect(ctx, x - width / 2, y - height / 2, width, height, 12);
  ctx.fill();
  ctx.stroke();

  // Reset shadow
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  // Title
  ctx.fillStyle = textPrimary;
  ctx.font = 'bold 16px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  // Word wrapping
  const words = (task.name || 'משימה').split(' ');
  let line = '';
  let lineY = y - height / 2 + 20;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > width - 40 && n > 0) {
      ctx.fillText(line, x, lineY);
      line = words[n] + ' ';
      lineY += 20;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, lineY);

  // Progress bar
  if (total > 0) {
    const barY = y + 10;
    const barWidth = width - 50;
    const barHeight = 8;
    const barX = x - barWidth / 2;

    // Background
    ctx.fillStyle = 'rgba(128,128,128,0.2)';
    roundRect(ctx, barX, barY, barWidth, barHeight, 4);
    ctx.fill();

    // Fill
    const fillWidth = (barWidth * progress) / 100;
    ctx.fillStyle = progressColor;
    roundRect(ctx, barX, barY, fillWidth, barHeight, 4);
    ctx.fill();

    // Counter
    ctx.fillStyle = textMuted;
    ctx.font = '12px Segoe UI';
    ctx.fillText(`${done}/${total}`, x, barY + 15);
  }

  // Date at bottom
  if (dateText) {
    ctx.fillStyle = textTertiary;
    ctx.font = '13px Segoe UI';
    ctx.fillText(`${daysText} | ${dateText}`, x, y + height / 2 - 25);
  }

  return {
    drawNode() { return false; },
    drawExternalLabel() { return false; },
    nodeDimensions: { width, height },
  };
}
