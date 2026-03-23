import SubtaskItem from './SubtaskItem';
import styles from './SubtaskList.module.css';

export default function SubtaskList({ subtasks, onToggle, onRemove, onEdit }) {
  if (!subtasks || subtasks.length === 0) {
    return (
      <div className={styles.empty}>
        <i className={`fas fa-clipboard-list ${styles.emptyIcon}`}></i>
        אין משימות משנה
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {subtasks.map((sub, index) => (
        <SubtaskItem
          key={sub._id || index}
          subtask={sub}
          index={index}
          onToggle={onToggle}
          onRemove={onRemove}
          onEdit={onEdit}
        />
      ))}
    </div>
  );
}
