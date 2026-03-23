import { useDraggable } from '@dnd-kit/core';
import styles from './BoardCard.module.css';

const PRIORITY_META = {
  high:   { label: 'גבוהה', color: '#ef4444', icon: 'fa-arrow-up' },
  medium: { label: 'בינונית', color: '#f97316', icon: 'fa-minus' },
  low:    { label: 'נמוכה', color: '#22c55e', icon: 'fa-arrow-down' },
};

export default function BoardCard({ item, onEdit, isOverlay }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: item._id,
  });

  const priority = item.priority ? PRIORITY_META[item.priority] : null;

  const cardClass = [
    styles.card,
    isDragging ? styles.cardDragging : '',
    isOverlay ? styles.cardOverlay : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      ref={setNodeRef}
      className={cardClass}
      {...listeners}
      {...attributes}
    >
      <div className={styles.cardTop}>
        <div className={styles.cardName}>{item.name}</div>
        {!isOverlay && (
          <button className={styles.editBtn} onClick={(e) => { e.stopPropagation(); onEdit?.(); }}>
            <i className="fas fa-pen" />
          </button>
        )}
      </div>

      <div className={styles.parentName}>
        <i className="fas fa-link" />
        {item.taskName}
      </div>

      {item.notes && item.notes.length > 0 && (
        <div className={styles.notes}>
          <i className="fas fa-file-alt" />
          <span>{item.notes.length} תיעודים</span>
        </div>
      )}

      <div className={styles.cardMeta}>
        {priority && (
          <span className={styles.priorityBadge} style={{ '--pri-color': priority.color }}>
            <i className={`fas ${priority.icon}`} />
            {priority.label}
          </span>
        )}
        {item.estimatedHours > 0 && (
          <span className={styles.hoursBadge}>
            <i className="fas fa-clock" />
            {item.estimatedHours} שעות
          </span>
        )}
      </div>
    </div>
  );
}
