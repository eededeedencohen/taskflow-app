import SubtaskItem from './SubtaskItem';

export default function SubtaskList({ subtasks, onToggle, onRemove, onEdit }) {
  if (!subtasks || subtasks.length === 0) {
    return (
      <div style={{ textAlign: 'center', color: '#64748b', fontSize: '0.8rem', padding: '10px' }}>
        אין משימות משנה
      </div>
    );
  }

  return (
    <div style={{
      background: 'rgba(0, 0, 0, 0.2)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      borderRadius: '8px',
      padding: '10px',
      maxHeight: '150px',
      overflowY: 'auto',
    }}>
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
