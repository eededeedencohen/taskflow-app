import { useMemo } from 'react';
import AnimatedCounter from './AnimatedCounter';
import styles from './StatsPanel.module.css';

export default function StatsPanel({ tasks }) {
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const pending = tasks.filter((t) => t.status === 'Pending').length;
    const stuck = tasks.filter((t) => t.status === 'Stuck').length;

    const today = new Date().toISOString().split('T')[0];
    const overdue = tasks.filter((t) => {
      if (!t.deadline || t.status === 'Completed') return false;
      return new Date(t.deadline).toISOString().split('T')[0] < today;
    }).length;

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const totalSubtasks = tasks.reduce((sum, t) => sum + (t.subtasks?.length || 0), 0);
    const doneSubtasks = tasks.reduce(
      (sum, t) => sum + (t.subtasks?.filter((s) => s.isCompleted).length || 0),
      0
    );

    return { total, completed, inProgress, pending, stuck, overdue, completionRate, totalSubtasks, doneSubtasks };
  }, [tasks]);

  const cards = [
    { label: 'סה"כ משימות', value: stats.total, icon: 'fa-layer-group', color: '#3b82f6', glow: '59, 130, 246' },
    { label: 'בביצוע', value: stats.inProgress, icon: 'fa-spinner fa-pulse', color: '#facc15', glow: '250, 204, 21' },
    { label: 'הושלמו', value: stats.completed, icon: 'fa-check-circle', color: '#4ade80', glow: '74, 222, 128' },
    { label: 'ממתינות', value: stats.pending, icon: 'fa-clock', color: '#94a3b8', glow: '148, 163, 184' },
    { label: 'תקועות', value: stats.stuck, icon: 'fa-exclamation-triangle', color: '#f87171', glow: '248, 113, 113' },
    { label: 'באיחור', value: stats.overdue, icon: 'fa-fire', color: '#ef4444', glow: '239, 68, 68' },
  ];

  return (
    <div className={styles.statsPanel}>
      <div className={styles.cardsGrid}>
        {cards.map((card, i) => (
          <div
            key={card.label}
            className={`${styles.statCard} ${card.value > 0 && card.label === 'באיחור' ? styles.pulse : ''}`}
            style={{
              '--card-color': card.color,
              '--card-glow': card.glow,
              animationDelay: `${i * 0.1}s`,
            }}
          >
            <div className={styles.cardIcon}>
              <i className={`fas ${card.icon}`} />
            </div>
            <div className={styles.cardValue}>
              <AnimatedCounter value={card.value} />
            </div>
            <div className={styles.cardLabel}>{card.label}</div>
            <div className={styles.cardGlow} />
          </div>
        ))}
      </div>

      <div className={styles.progressSection}>
        <div className={styles.progressHeader}>
          <span className={styles.progressLabel}>
            <i className="fas fa-chart-line" /> התקדמות כללית
          </span>
          <span className={styles.progressPercent}>
            <AnimatedCounter value={stats.completionRate} />%
          </span>
        </div>
        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${stats.completionRate}%` }}
          />
          <div className={styles.progressScanline} />
        </div>
        <div className={styles.progressSub}>
          {stats.doneSubtasks} / {stats.totalSubtasks} תתי-משימות הושלמו
        </div>
      </div>
    </div>
  );
}
