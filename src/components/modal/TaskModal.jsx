import { useState, useEffect, useRef } from 'react';
import { useTasks } from '../../hooks/useTasks';
import { getTaskProgress, getIncompleteDependencies } from '../../utils/taskHelpers';
import { formatDateInput } from '../../utils/dateHelpers';
import SubtaskList from './SubtaskList';
import ChatSection from './ChatSection';
import styles from './TaskModal.module.css';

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

    // Auto-update status
    const { total, progress } = getTaskProgress({ subtasks: updated });
    if (progress === 100 && total > 0) setStatus('Completed');
    else if (progress > 0 && status !== 'Stuck') setStatus('In Progress');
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

    // Check dependency validation for "In Progress"
    if (status === 'In Progress' && task) {
      const incompleteDeps = getIncompleteDependencies(task, tasks);
      if (incompleteDeps.length > 0) {
        alert(`לא ניתן להתחיל משימה זו!\nהמשימות הבאות עדיין לא הושלמו:\n- ${incompleteDeps.join('\n- ')}`);
        return;
      }
    }

    // Auto-set status based on progress
    let finalStatus = status;
    const { total, progress } = getTaskProgress({ subtasks });
    if (progress === 100 && total > 0) finalStatus = 'Completed';
    else if (progress > 0 && finalStatus !== 'Stuck') finalStatus = 'In Progress';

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
    if (!confirm('למחוק?')) return;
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
        <div className={styles.header}>
          <h2>{isNew ? 'משימה חדשה' : `עריכה: ${task?.name || ''}`}</h2>
          <button className={styles.closeBtn} onClick={closeModal}>&times;</button>
        </div>

        <div className={styles.body}>
          <div className={styles.formGroup}>
            <label>שם המשימה</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className={styles.formGroup}>
            <label>פירוט / תיאור המשימה</label>
            <textarea
              rows="3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="פירוט המשימה, יעדים, הערות..."
            />
          </div>

          <div className={styles.formGroup}>
            <label>שלבי ביצוע (Subtasks)</label>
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
                placeholder="שם תת-משימה"
              />
              <input
                type="text"
                value={newSubDesc}
                onChange={(e) => setNewSubDesc(e.target.value)}
                placeholder="תיאור קצר (אופציונלי)"
              />
              <button className={styles.btnAddSubtask} onClick={handleAddSubtask}>
                הוסף תת-משימה
              </button>
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>סטטוס</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="Pending">ממתין</option>
                <option value="In Progress">בביצוע</option>
                <option value="Completed">הושלם</option>
                <option value="Stuck">תקוע</option>
              </select>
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

          {!isNew && task && <ChatSection taskId={task._id} />}
        </div>

        <div className={styles.footer}>
          {!isNew && (
            <button className="btn-danger" onClick={handleDelete}>מחק</button>
          )}
          <button className="btn-primary" onClick={handleSave}>שמור</button>
        </div>
      </div>
    </div>
  );
}
