import { useState } from 'react';
import { formatDateHebrew } from '../../utils/dateHelpers';
import styles from './TaskTable.module.css';

const STATUS_MAP = {
  Pending:       { label: 'ממתין',  color: '#94a3b8', rgb: '148,163,184' },
  'In Progress': { label: 'בביצוע', color: '#facc15', rgb: '250,204,21' },
  Completed:     { label: 'הושלם',  color: '#4ade80', rgb: '74,222,128' },
  Stuck:         { label: 'תקוע',   color: '#f87171', rgb: '248,113,113' },
};

export default function TaskRow({ task, allTasks, onEdit, onShowGraph, index }) {
  const [expanded, setExpanded] = useState(false);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const deadline = task.deadline ? new Date(task.deadline) : null;
  const isOverdue = deadline && deadline < today && task.status !== 'Completed';
  const daysLeft = deadline ? Math.ceil((deadline - today) / 86400000) : null;

  const subs = task.subtasks || [];
  const done = subs.filter((s) => s.isCompleted).length;
  const progress = subs.length > 0 ? Math.round((done / subs.length) * 100) : 0;

  const st = STATUS_MAP[task.status] || STATUS_MAP.Pending;
  const isActive = task.status === 'In Progress' || task.status === 'Stuck';

  const deps = task.dependencies || [];

  const deadlineClass = isOverdue
    ? styles.deadlineOverdue
    : daysLeft !== null && daysLeft <= 3 && daysLeft >= 0
      ? styles.deadlineWarning
      : '';

  return (
    <div
      className={isOverdue ? styles.rowOverdue : styles.row}
      style={{
        '--row-accent': st.color,
        '--status-color': st.color,
        '--status-rgb': st.rgb,
        animationDelay: `${0.05 * index}s`,
      }}
      onDoubleClick={() => onEdit(task._id)}
    >
      {/* Name */}
      <div className={styles.cell} style={{ width: '38%' }}>
        <div className={styles.taskNameRow}>
          <div className={styles.taskName}>{task.name}</div>
          {subs.length > 0 && (
            <button
              className={`${styles.expandBtn} ${expanded ? styles.expandBtnOpen : ''}`}
              onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
              title={expanded ? 'צמצם' : 'הרחב תתי-משימות'}
            >
              <i className="fas fa-chevron-down" />
            </button>
          )}
        </div>
        {task.description && <div className={styles.taskDesc}>{task.description}</div>}
        {subs.length > 0 && !expanded && (
          <div className={styles.subsMarqueeWrap}>
            <div className={styles.subsMarquee}>
              {subs.map((s, i) => (
                <span key={i} className={styles.subInline} style={{ color: s.isCompleted ? '#4ade80' : '#94a3b8' }}>
                  {s.isCompleted ? '✓' : '○'} {s.name}
                  {i < subs.length - 1 && <span className={styles.subSep}>|</span>}
                </span>
              ))}
            </div>
          </div>
        )}
        {expanded && (
          <div className={styles.subsExpanded}>
            {subs.map((s, i) => (
              <div key={i} className={styles.subItem} style={{ '--sub-color': s.isCompleted ? '#4ade80' : '#94a3b8' }}>
                <span className={styles.subCheck}>{s.isCompleted ? '✓' : '○'}</span>
                <span className={s.isCompleted ? styles.subNameDone : styles.subName}>{s.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status */}
      <div className={styles.cell} style={{ width: '12%' }}>
        <span className={styles.statusDot}>
          <span className={`${styles.statusIndicator} ${isActive ? styles.statusPulse : ''}`} />
          {st.label}
        </span>
      </div>

      {/* Progress */}
      <div className={styles.cell} style={{ width: '15%' }}>
        <div className={styles.progressBar}>
          <div className={styles.progressTrack}>
            <div className={styles.progressFill} style={{ width: `${progress}%` }} />
          </div>
          <span className={styles.progressText}>{done}/{subs.length}</span>
        </div>
      </div>

      {/* Deadline */}
      <div className={styles.cell} style={{ width: '13%' }}>
        <div className={deadlineClass}>
          {formatDateHebrew(task.deadline)}
        </div>
        {daysLeft !== null && task.status !== 'Completed' && (
          <div className={styles.daysLeft}>
            {isOverdue
              ? `איחור ${Math.abs(daysLeft)} ימים`
              : daysLeft === 0
                ? 'היום!'
                : `עוד ${daysLeft} ימים`}
          </div>
        )}
      </div>

      {/* Dependencies */}
      <div className={styles.cell} style={{ width: '14%' }}>
        {deps.length > 0 ? deps.map((dep) => {
          const depId = typeof dep === 'object' ? dep._id : dep;
          const depTask = allTasks.find((t) => t._id === depId);
          const depStatus = depTask ? (STATUS_MAP[depTask.status] || STATUS_MAP.Pending) : STATUS_MAP.Pending;
          return (
            <span
              key={depId}
              className={styles.depTag}
              style={{
                background: `rgba(${depStatus.rgb}, 0.12)`,
                color: depStatus.color,
                borderColor: `rgba(${depStatus.rgb}, 0.25)`,
              }}
              title={depTask?.name || depId}
            >
              {depTask ? depTask.name : `#${depId.slice(-6)}`}
            </span>
          );
        }) : <span style={{ color: '#334155' }}>-</span>}
      </div>

      {/* Actions */}
      <div className={styles.cell} style={{ width: '8%', display: 'flex', gap: '4px' }}>
        <button className={styles.eyeBtn} onClick={(e) => { e.stopPropagation(); onShowGraph?.(task._id); }} title="הצג גרף קשור">
          <i className="fas fa-eye" />
        </button>
        <button className={styles.editBtn} onClick={() => onEdit(task._id)}>
          <i className="fas fa-pen" />
        </button>
      </div>
    </div>
  );
}
