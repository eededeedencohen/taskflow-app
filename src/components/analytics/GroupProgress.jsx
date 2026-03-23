import AnimatedCounter from '../table/AnimatedCounter';
import ChartCard from './ChartCard';
import styles from './GroupProgress.module.css';

function getBarColor(percent) {
  if (percent >= 80) return '#22c55e';
  if (percent >= 50) return '#3b82f6';
  if (percent >= 25) return '#f97316';
  return '#6366f1';
}

export default function GroupProgress({ groups }) {
  if (!groups || groups.length === 0) {
    return (
      <ChartCard title="התקדמות לפי קבוצה" icon="fa-layer-group">
        <div style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 40 }}>
          אין קבוצות להצגה
        </div>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="התקדמות לפי קבוצה" icon="fa-layer-group">
      <div className={styles.groupList}>
        {groups.map((group, i) => {
          const color = getBarColor(group.percent);
          return (
            <div key={group.name} className={styles.groupRow} style={{ animationDelay: `${i * 0.06}s` }}>
              <div className={styles.groupInfo}>
                <span className={styles.groupName}>{group.name}</span>
                <span className={styles.groupStats}>
                  <AnimatedCounter value={group.completed} /> / {group.total}
                </span>
              </div>
              <div className={styles.barTrack}>
                <div
                  className={styles.barFill}
                  style={{ width: `${group.percent}%`, '--bar-color': color }}
                />
              </div>
              <span className={styles.barPercent} style={{ color }}>
                <AnimatedCounter value={group.percent} />%
              </span>
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}
