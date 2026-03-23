import { useState, useEffect, useRef } from 'react';
import { useTasks } from '../../hooks/useTasks';
import { getTaskProgress, getIncompleteDependencies } from '../../utils/taskHelpers';
import { formatDateInput } from '../../utils/dateHelpers';
import SubtaskList from './SubtaskList';
import ChatSection from './ChatSection';
import styles from './TaskModal.module.css';

const STATUS_META = {
  Pending: { label: 'ממתין', color: '#6366f1' },
  'In Progress': { label: 'בביצוע', color: '#f97316' },
  Completed: { label: 'הושלם', color: '#22c55e' },
  Stuck: { label: 'תקוע', color: '#ef4444' },
};

export default function TaskModal() {
  const { tasks, selectedTaskId, isModalOpen, closeModal, createTask, updateTask, deleteTask } = useTasks();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Pending');
  const [deadline, setDeadline] = useState('');
  const [subtasks, setSubtasks] = useState([]);
  const [newSubName, setNewSubName] = useState('');
  const [newSubDesc, setNewSubDesc] = useState('');

  const isNew = selectedTaskId === 'NEW';
  const task = isNew ? null : tasks.find((t) => t._id === selectedTaskId);
  const overlayRef = useRef(null);

  useEffect(() => {
    if (!isModalOpen) return;
    if (isNew) {
      setName('');
      setDescription('');
      setStatus('Pending');
      setDeadline('');
      setSubtasks([]);
    } else if (task) {
      setName(task.name);
      setDescription(task.description || '');
      setStatus(task.status);
      setDeadline(formatDateInput(task.deadline));
      setSubtasks(task.subtasks ? task.subtasks.map((s) => ({ ...s })) : []);
    }
  }, [isModalOpen, selectedTaskId, task, isNew]);

  if (!isModalOpen) return null;

  const { total, done, progress } = (() => {
    const t = subtasks.length;
    const d = subtasks.filter((s) => s.isCompleted).length;
    return { total: t, done: d, progress: t > 0 ? Math.round((d / t) * 100) : 0 };
  })();

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) closeModal();
  };

  const handleAddSubtask = () => {
    if (!newSubName.trim()) {
      alert('חובה להזין שם תת-משימה');
      return;
    }
    setSubtasks((prev) => [
      ...prev,
      { name: newSubName.trim(), description: newSubDesc.trim(), isCompleted: false },
    ]);
    setNewSubName('');
    setNewSubDesc('');
  };

  const handleToggleSubtask = (index) => {
    const currentTask = task || { dependencies: [] };
    const willComplete = !subtasks[index].isCompleted;

    if (willComplete) {
      const incompleteDeps = getIncompleteDependencies(currentTask, tasks);
      if (incompleteDeps.length > 0) {
        alert(`לא ניתן להתחיל תת-משימה זו!\nהמשימות הבאות עדיין לא הושלמו:\n- ${incompleteDeps.join('\n- ')}`);
        return;
      }
    }

    const updated = subtasks.map((s, i) =>
      i === index ? { ...s, isCompleted: willComplete } : s
    );
    setSubtasks(updated);

    const prog = getTaskProgress({ subtasks: updated });
    if (prog.progress === 100 && prog.total > 0) setStatus('Completed');
    else if (prog.progress > 0 && status !== 'Stuck') setStatus('In Progress');
  };

  const handleRemoveSubtask = (index) => {
    setSubtasks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEditSubtask = (index, newName, newDesc) => {
    setSubtasks((prev) =>
      prev.map((s, i) => (i === index ? { ...s, name: newName, description: newDesc } : s))
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      alert('חובה להזין שם');
      return;
    }
    if (subtasks.length === 0) {
      alert('חובה להוסיף לפחות תת-משימה אחת');
      return;
    }

    if (status === 'In Progress' && task) {
      const incompleteDeps = getIncompleteDependencies(task, tasks);
      if (incompleteDeps.length > 0) {
        alert(`לא ניתן להתחיל משימה זו!\nהמשימות הבאות עדיין לא הושלמו:\n- ${incompleteDeps.join('\n- ')}`);
        return;
      }
    }

    let finalStatus = status;
    const prog = getTaskProgress({ subtasks });
    if (prog.progress === 100 && prog.total > 0) finalStatus = 'Completed';
    else if (prog.progress > 0 && finalStatus !== 'Stuck') finalStatus = 'In Progress';

    const taskData = {
      name: name.trim(),
      description: description.trim(),
      status: finalStatus,
      deadline: deadline || undefined,
      subtasks: subtasks.map((s) => ({
        ...(s._id ? { _id: s._id } : {}),
        name: s.name,
        description: s.description,
        isCompleted: s.isCompleted,
      })),
    };

    try {
      if (isNew) {
        await createTask(taskData);
      } else {
        await updateTask(selectedTaskId, taskData);
      }
      closeModal();
    } catch (err) {
      alert(err.response?.data?.message || 'שגיאה בשמירה');
    }
  };

  const handleDelete = async () => {
    if (!confirm('למחוק את המשימה?')) return;
    try {
      await deleteTask(selectedTaskId);
      closeModal();
    } catch (err) {
      alert(err.response?.data?.message || 'שגיאה במחיקה');
    }
  };

  return (
    <div className={styles.overlay} ref={overlayRef} onClick={handleOverlayClick}>
      <div className={styles.content} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerInfo}>
            <div className={`${styles.headerIcon} ${isNew ? styles.headerIconNew : styles.headerIconEdit}`}>
              <i className={isNew ? 'fas fa-plus' : 'fas fa-pen'}></i>
            </div>
            <div>
              <h2 className={styles.headerTitle}>
                {isNew ? 'משימה חדשה' : task?.name || ''}
              </h2>
              {!isNew && (
                <div className={styles.headerSubtitle}>
                  עריכת משימה · {done}/{total} שלבים
                </div>
              )}
            </div>
          </div>
          <button className={styles.closeBtn} onClick={closeModal}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Progress bar for edit mode */}
        {!isNew && total > 0 && (
          <div className={styles.progressSection}>
            <div className={styles.progressHeader}>
              <span className={styles.progressLabel}>התקדמות כללית</span>
              <span className={styles.progressValue}>{progress}%</span>
            </div>
            <div className={styles.progressTrack}>
              <div
                className={`${styles.progressFill} ${progress === 100 ? styles.progressFillComplete : ''}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className={styles.body}>
          {/* Basic Info */}
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <i className="fas fa-info-circle"></i>
              פרטי משימה
              <div className={styles.sectionDivider} />
            </div>

            <div className={styles.formGroup}>
              <label>שם המשימה</label>
              <input
                type="text"
                className={styles.nameInput}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="הזן שם משימה..."
              />
            </div>

            <div className={styles.formGroup}>
              <label>תיאור</label>
              <textarea
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="פירוט המשימה, יעדים, הערות..."
              />
            </div>
          </div>

          {/* Subtasks */}
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <i className="fas fa-list-check"></i>
              שלבי ביצוע
              {total > 0 && <span style={{ opacity: 0.6, fontWeight: 400 }}>({done}/{total})</span>}
              <div className={styles.sectionDivider} />
            </div>

            <SubtaskList
              subtasks={subtasks}
              onToggle={handleToggleSubtask}
              onRemove={handleRemoveSubtask}
              onEdit={handleEditSubtask}
            />
            <div className={styles.subtaskInputs}>
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSubtask()}
                placeholder="שם תת-משימה"
              />
              <input
                type="text"
                value={newSubDesc}
                onChange={(e) => setNewSubDesc(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSubtask()}
                placeholder="תיאור קצר (אופציונלי)"
              />
              <button className={styles.btnAddSubtask} onClick={handleAddSubtask}>
                <i className="fas fa-plus" style={{ marginLeft: '4px' }}></i>
                הוסף
              </button>
            </div>
          </div>

          {/* Status & Deadline */}
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <i className="fas fa-sliders"></i>
              הגדרות
              <div className={styles.sectionDivider} />
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>סטטוס</label>
                <div className={styles.statusWrapper}>
                  <span
                    className={styles.statusDot}
                    style={{ background: STATUS_META[status]?.color || '#6366f1' }}
                  />
                  <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    {Object.entries(STATUS_META).map(([val, meta]) => (
                      <option key={val} value={val}>{meta.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className={styles.formGroup}>
                <label>דד-ליין</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Chat / Notes */}
          {!isNew && task && <ChatSection taskId={task._id} />}
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          {!isNew && (
            <button className={styles.btnDelete} onClick={handleDelete}>
              <i className="fas fa-trash-alt"></i>
              מחק
            </button>
          )}
          <div className={styles.footerActions}>
            <button className={styles.btnSave} onClick={handleSave}>
              <i className="fas fa-check"></i>
              {isNew ? 'צור משימה' : 'שמור שינויים'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
