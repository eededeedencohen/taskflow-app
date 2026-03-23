import { formatDateHebrew } from '../../utils/dateHelpers';
import ChartCard from './ChartCard';
import styles from './RecentCompletions.module.css';

export default function RecentCompletions({ tasks }) {
  if (!tasks || tasks.length === 0) {
    return (
      <ChartCard title="הושלמו לאחרונה" icon="fa-trophy">
        <div className={styles.empty}>
          <i className="fas fa-hourglass-half" />
          <span>אין משימות שהושלמו עדיין</span>
        </div>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="הושלמו לאחרונה" icon="fa-trophy">
      <div className={styles.list}>
        {tasks.map((task, i) => {
          const subs = task.subtasks || [];
          return (
            <div key={task._id} className={styles.item} style={{ animationDelay: `${i * 0.06}s` }}>
              <div className={styles.checkIcon}>
                <i className="fas fa-check" />
              </div>
              <div className={styles.itemContent}>
                <div className={styles.itemName}>{task.name}</div>
                <div className={styles.itemMeta}>
                  <span>{formatDateHebrew(task.updatedAt)}</span>
                  {subs.length > 0 && (
                    <span className={styles.subCount}>
                      <i className="fas fa-tasks" /> {subs.length} תתי-משימות
                    </span>
                  )}
                  {task.groupName && (
                    <span className={styles.groupBadge}>{task.groupName}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}
