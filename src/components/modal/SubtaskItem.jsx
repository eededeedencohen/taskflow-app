import { useState } from 'react';
import styles from './SubtaskItem.module.css';

export default function SubtaskItem({ subtask, index, onToggle, onRemove, onEdit }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(subtask.name);
  const [editDesc, setEditDesc] = useState(subtask.description);

  const handleSave = () => {
    if (!editName.trim()) {
      alert('חובה להזין שם תת-משימה');
      return;
    }
    onEdit(index, editName.trim(), editDesc.trim());
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditName(subtask.name);
    setEditDesc(subtask.description);
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') handleCancel();
  };

  if (isEditing) {
    return (
      <div className={styles.item}>
        <input
          type="checkbox"
          className={styles.checkbox}
          checked={subtask.isCompleted}
          disabled
        />
        <div className={styles.editFields}>
          <input
            type="text"
            className={styles.editInput}
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="שם תת-משימה"
            autoFocus
          />
          <input
            type="text"
            className={styles.editInput}
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="תיאור"
          />
        </div>
        <button onClick={handleSave} className={`${styles.actionBtn} ${styles.btnSaveEdit}`} title="שמירה">
          <i className="fas fa-check"></i>
        </button>
        <button onClick={handleCancel} className={`${styles.actionBtn} ${styles.btnCancelEdit}`} title="ביטול">
          <i className="fas fa-undo"></i>
        </button>
      </div>
    );
  }

  return (
    <div className={`${styles.item} ${subtask.isCompleted ? styles.itemCompleted : ''}`}>
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={subtask.isCompleted}
        onChange={() => onToggle(index)}
      />
      <div className={styles.info}>
        <div className={`${styles.name} ${subtask.isCompleted ? styles.nameCompleted : ''}`}>
          {subtask.name}
        </div>
        {subtask.description && (
          <div className={styles.desc}>{subtask.description}</div>
        )}
      </div>
      <div className={styles.actions}>
        <button onClick={() => setIsEditing(true)} className={`${styles.actionBtn} ${styles.btnEdit}`} title="עריכה">
          <i className="fas fa-pen-to-square"></i>
        </button>
        <button onClick={() => onRemove(index)} className={`${styles.actionBtn} ${styles.btnRemove}`} title="מחיקה">
          <i className="fas fa-trash-alt"></i>
        </button>
      </div>
    </div>
  );
}
