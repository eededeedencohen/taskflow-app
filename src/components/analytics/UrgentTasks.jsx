import { useTasks } from '../../hooks/useTasks';
import { formatDateHebrew } from '../../utils/dateHelpers';
import ChartCard from './ChartCard';
import styles from './UrgentTasks.module.css';

function getUrgencyMeta(daysLeft) {
  if (daysLeft < 0) return { color: '#ef4444', label: `איחור ${Math.abs(daysLeft)} ימים` };
  if (daysLeft === 0) return { color: '#ef4444', label: 'היום!' };
  if (daysLeft <= 3) return { color: '#f97316', label: `עוד ${daysLeft} ימים` };
  if (daysLeft <= 7) return { color: '#facc15', label: `עוד ${daysLeft} ימים` };
  return { color: '#6366f1', label: `עוד ${daysLeft} ימים` };
}

export default function UrgentTasks({ tasks }) {
  const { openModal } = useTasks();

  if (!tasks || tasks.length === 0) {
    return (
      <ChartCard title="משימות דחופות" icon="fa-fire">
        <div className={styles.empty}>
          <i className="fas fa-check-circle" />
          <span>אין משימות דחופות</span>
        </div>
      </ChartCard>
    );
  }

  return (
    <ChartCard title="משימות דחופות" icon="fa-fire">
      <div className={styles.list}>
        {tasks.map((task, i) => {
          const meta = getUrgencyMeta(task.daysLeft);
          return (
            <div
              key={task._id}
              className={styles.item}
              style={{ '--accent': meta.color, animationDelay: `${i * 0.05}s` }}
              onClick={() => openModal(task._id)}
            >
              <div className={styles.accentBar} />
              <div className={styles.itemContent}>
                <div className={styles.itemName}>{task.name}</div>
                <div className={styles.itemMeta}>
                  <span className={styles.deadlineBadge} style={{ color: meta.color }}>
                    {meta.label}
                  </span>
                  <span className={styles.dateBadge}>
                    {formatDateHebrew(task.deadline)}
                  </span>
                  {task.groupName && (
                    <span className={styles.groupBadge}>{task.groupName}</span>
                  )}
                </div>
              </div>
              <i className={`fas fa-chevron-left ${styles.arrow}`} />
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}
