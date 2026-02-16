import styles from './ContextMenu.module.css';

export default function ContextMenu({ visible, x, y, onDelete, onClose }) {
  if (!visible) return null;

  return (
    <div
      className={styles.contextMenu}
      style={{ left: `${x}px`, top: `${y}px` }}
    >
      <div
        className={`${styles.menuItem} ${styles.deleteItem}`}
        onClick={onDelete}
      >
        <i className="fas fa-trash-alt"></i> מחק חיבור
      </div>
      <div className={styles.menuItem} onClick={onClose}>
        <i className="fas fa-times"></i> ביטול
      </div>
    </div>
  );
}
