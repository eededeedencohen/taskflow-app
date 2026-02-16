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
      <label style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 500 }}>
        תגובות צוות
      </label>
      <div className={styles.chatList}>
        {loading ? (
          <div style={{ color: '#64748b', fontSize: '0.85rem' }}>טוען...</div>
        ) : notes.length === 0 ? (
          <div style={{ color: '#64748b', fontSize: '0.85rem' }}>אין תגובות</div>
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
        <button className="btn-primary" onClick={handleSend}>שלח</button>
      </div>
    </div>
  );
}
