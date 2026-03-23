import { useState, useEffect } from 'react';
import * as noteApi from '../../api/noteApi';
import styles from './ChatSection.module.css';

export default function ChatSection({ taskId }) {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!taskId) return;
    const loadNotes = async () => {
      setLoading(true);
      try {
        const data = await noteApi.getNotes(taskId);
        setNotes(data);
      } catch {
        setNotes([]);
      }
      setLoading(false);
    };
    loadNotes();
  }, [taskId]);

  const handleSend = async () => {
    if (!text.trim() || !taskId) return;
    try {
      const note = await noteApi.createNote(taskId, text.trim());
      setNotes((prev) => [...prev, note]);
      setText('');
    } catch (err) {
      console.error('Failed to send note:', err);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  return (
    <div className={styles.chatSection}>
      <div className={styles.sectionHeader}>
        <i className="fas fa-comments"></i>
        תגובות צוות
        <div className={styles.sectionDivider} />
      </div>
      <div className={styles.chatList}>
        {loading ? (
          <div className={styles.emptyState}>טוען...</div>
        ) : notes.length === 0 ? (
          <div className={styles.emptyState}>אין תגובות</div>
        ) : (
          notes.map((n) => (
            <div key={n._id} className={styles.chatMsg}>
              <strong>{n.author?.name || 'Unknown'}:</strong> {n.text}
            </div>
          ))
        )}
      </div>
      <div className={styles.chatInput}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="כתוב תגובה..."
        />
        <button className={styles.btnSend} onClick={handleSend}>
          <i className="fas fa-paper-plane" style={{ marginLeft: '4px' }}></i>
          שלח
        </button>
      </div>
    </div>
  );
}