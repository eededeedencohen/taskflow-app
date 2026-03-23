import { useState, useRef, useEffect } from 'react';
import styles from './CardEditor.module.css';

const PRIORITIES = [
  { value: '', label: 'ללא' },
  { value: 'low', label: 'נמוכה', color: '#22c55e' },
  { value: 'medium', label: 'בינונית', color: '#f97316' },
  { value: 'high', label: 'גבוהה', color: '#ef4444' },
];

function formatTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export default function CardEditor({ item, onSave, onCancel, onRemove, onAddNote }) {
  const [priority, setPriority] = useState(item.priority || '');
  const [hours, setHours] = useState(item.estimatedHours || 0);
  const [noteText, setNoteText] = useState('');
  const notesEndRef = useRef(null);
  const existingNotes = item.notes || [];

  useEffect(() => {
    notesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [existingNotes.length]);

  const handleSave = () => {
    onSave({ priority: priority || null, estimatedHours: Number(hours) || 0 });
  };

  const handleAddNote = () => {
    const text = noteText.trim();
    if (!text) return;
    onAddNote(item.taskId, item._id, text);
    setNoteText('');
  };

  const handleNoteKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAddNote();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') onCancel();
  };

  return (
    <div className={styles.editor} onKeyDown={handleKeyDown}>
      <div className={styles.editorName}>{item.name}</div>
      <div className={styles.parentName}>
        <i className="fas fa-link" /> {item.taskName}
      </div>

      <div className={styles.field}>
        <label className={styles.label}>עדיפות</label>
        <div className={styles.priorityRow}>
          {PRIORITIES.map((p) => (
            <button
              type="button"
              key={p.value}
              className={`${styles.priBtn} ${priority === p.value ? styles.priBtnActive : ''}`}
              style={p.color ? { '--pri-color': p.color } : {}}
              onClick={() => setPriority(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.field}>
        <label className={styles.label}>זמן משוער (שעות)</label>
        <input
          type="number"
          min="0"
          step="0.5"
          className={styles.input}
          value={hours}
          onChange={(e) => setHours(e.target.value)}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label}>
          <i className="fas fa-history" /> תיעוד ({existingNotes.length})
        </label>
        <div className={styles.notesList}>
          {existingNotes.length === 0 && (
            <div className={styles.notesEmpty}>אין תיעוד עדיין</div>
          )}
          {existingNotes.map((note, i) => (
            <div key={i} className={styles.noteItem}>
              <span className={styles.noteTime}>{formatTime(note.createdAt)}</span>
              <span className={styles.noteText}>{note.text}</span>
            </div>
          ))}
          <div ref={notesEndRef} />
        </div>
        <div className={styles.noteInputRow}>
          <input
            type="text"
            className={styles.noteInput}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={handleNoteKeyDown}
            placeholder="הוסף תיעוד..."
          />
          <button type="button" className={styles.noteAddBtn} onClick={handleAddNote} disabled={!noteText.trim()}>
            <i className="fas fa-paper-plane" />
          </button>
        </div>
      </div>

      <div className={styles.actions}>
        <button type="button" className={styles.saveBtn} onClick={handleSave}>
          <i className="fas fa-check" /> שמור
        </button>
        <button type="button" className={styles.cancelBtn} onClick={onCancel}>
          ביטול
        </button>
        <button type="button" className={styles.removeBtn} onClick={(e) => { e.stopPropagation(); onRemove(); }} title="הסר מהלוח">
          <i className="fas fa-times" /> הסר מהלוח
        </button>
      </div>
    </div>
  );
}
