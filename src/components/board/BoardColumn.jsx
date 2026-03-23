import { useDroppable } from '@dnd-kit/core';
import BoardCard from './BoardCard';
import CardEditor from './CardEditor';
import styles from './BoardColumn.module.css';

export default function BoardColumn({ column, items, onEditCard, onRemove, editingCard, onUpdateCard, onCloseEdit, onAddNote }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  return (
    <div
      ref={setNodeRef}
      className={`${styles.column} ${isOver ? styles.columnOver : ''}`}
      style={{ '--col-color': column.color, '--col-rgb': column.rgb }}
    >
      <div className={styles.columnHeader}>
        <div className={styles.headerRight}>
          <i className={`fas ${column.icon}`} style={{ color: column.color }} />
          <span className={styles.headerLabel}>{column.label}</span>
        </div>
        <span className={styles.countBadge}>{items.length}</span>
      </div>
      <div className={styles.columnCards}>
        {items.map((item) => (
          editingCard && editingCard.subtaskId === item._id ? (
            <CardEditor
              key={item._id}
              item={item}
              onSave={(data) => { onUpdateCard(item.taskId, item._id, data); onCloseEdit(); }}
              onCancel={onCloseEdit}
              onRemove={() => { onRemove(item.taskId, item._id); onCloseEdit(); }}
              onAddNote={onAddNote}
            />
          ) : (
            <BoardCard
              key={item._id}
              item={item}
              onEdit={() => onEditCard({ taskId: item.taskId, subtaskId: item._id })}
            />
          )
        ))}
        {items.length === 0 && (
          <div className={styles.emptyHint}>
            <i className="fas fa-inbox" />
            <span>גרור תתי-משימות לכאן</span>
          </div>
        )}
      </div>
    </div>
  );
}
