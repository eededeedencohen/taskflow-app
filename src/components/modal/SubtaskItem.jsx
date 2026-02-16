import { useState } from 'react';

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

  const itemStyle = {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '8px 5px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
  };

  const btnStyle = {
    background: 'transparent',
    border: 'none',
    fontSize: '1rem',
    cursor: 'pointer',
    padding: '0 6px',
  };

  if (isEditing) {
    return (
      <div style={itemStyle}>
        <input
          type="checkbox"
          checked={subtask.isCompleted}
          disabled
        />
        <div style={{ flex: 1, display: 'grid', gap: '6px' }}>
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            placeholder="שם תת-משימה"
            style={{ width: '100%', background: '#0f172a', border: '1px solid rgba(255,255,255,0.2)', color: '#e2e8f0', borderRadius: '6px', padding: '6px 8px', fontSize: '0.85rem' }}
          />
          <input
            type="text"
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
            placeholder="תיאור"
            style={{ width: '100%', background: '#0f172a', border: '1px solid rgba(255,255,255,0.2)', color: '#e2e8f0', borderRadius: '6px', padding: '6px 8px', fontSize: '0.85rem' }}
          />
        </div>
        <button onClick={handleSave} style={{ ...btnStyle, color: '#22c55e' }} title="שמירה">✔</button>
        <button onClick={handleCancel} style={{ ...btnStyle, color: '#94a3b8' }} title="ביטול">↩</button>
      </div>
    );
  }

  return (
    <div style={itemStyle}>
      <input
        type="checkbox"
        checked={subtask.isCompleted}
        onChange={() => onToggle(index)}
      />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>{subtask.name}</div>
        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{subtask.description || ''}</div>
      </div>
      <button onClick={() => setIsEditing(true)} style={{ ...btnStyle, color: '#94a3b8' }} title="עריכה">✎</button>
      <button onClick={() => onRemove(index)} style={{ ...btnStyle, color: '#f87171' }} title="מחיקה">×</button>
    </div>
  );
}
