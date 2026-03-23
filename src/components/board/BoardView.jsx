import { useState, useMemo, useCallback } from 'react';
import { DndContext, DragOverlay, closestCorners, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { useTasks } from '../../hooks/useTasks';
import BoardColumn from './BoardColumn';
import BoardCard from './BoardCard';
import SubtaskPool from './SubtaskPool';
import styles from './BoardView.module.css';

const COLUMNS = [
  { id: 'todo',       label: 'לביצוע',  icon: 'fa-clipboard-list', color: '#6366f1', rgb: '99,102,241' },
  { id: 'inprogress', label: 'בתהליך',  icon: 'fa-spinner',        color: '#f97316', rgb: '249,115,22' },
  { id: 'done',       label: 'הושלם',   icon: 'fa-check-circle',   color: '#22c55e', rgb: '34,197,94' },
];

export default function BoardView() {
  const { tasks, updateSubtaskBoard } = useTasks();
  const [activeItem, setActiveItem] = useState(null);
  const [editingCard, setEditingCard] = useState(null); // { taskId, subtaskId }
  const [poolOpen, setPoolOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  // Flatten all subtasks that are on the board (have a boardStatus)
  const boardItems = useMemo(() => {
    const items = { todo: [], inprogress: [], done: [] };
    tasks.forEach((task) => {
      (task.subtasks || []).forEach((sub) => {
        if (sub.boardStatus && items[sub.boardStatus]) {
          items[sub.boardStatus].push({
            ...sub,
            taskId: task._id,
            taskName: task.name,
            parentStatus: task.status,
          });
        }
      });
    });
    return items;
  }, [tasks]);

  // Pool: incomplete subtasks NOT on the board, only from eligible tasks
  // Eligible = task is "In Progress" OR all its dependencies are "Completed"
  const poolItems = useMemo(() => {
    const items = [];
    tasks.forEach((task) => {
      // Check if task is eligible
      const isInProgress = task.status === 'In Progress';
      const deps = task.dependencies || [];
      const allDepsCompleted = deps.length > 0 && deps.every((d) => {
        const depTask = typeof d === 'object' ? d : tasks.find((t) => t._id === d);
        return depTask && (typeof d === 'object' ? d.status : depTask.status) === 'Completed';
      });
      if (!isInProgress && !allDepsCompleted) return;

      (task.subtasks || []).forEach((sub) => {
        // Only incomplete subtasks that are not already on the board
        if (!sub.boardStatus && !sub.isCompleted) {
          items.push({
            ...sub,
            taskId: task._id,
            taskName: task.name,
          });
        }
      });
    });
    return items;
  }, [tasks]);

  const findSubItem = useCallback((dragId) => {
    for (const col of Object.values(boardItems)) {
      const item = col.find((s) => s._id === dragId);
      if (item) return item;
    }
    return null;
  }, [boardItems]);

  const handleDragStart = useCallback((event) => {
    const item = findSubItem(event.active.id);
    setActiveItem(item);
  }, [findSubItem]);

  const handleDragEnd = useCallback((event) => {
    const { active, over } = event;
    setActiveItem(null);
    if (!over) return;

    const newStatus = over.id; // droppable ID = column id
    if (!['todo', 'inprogress', 'done'].includes(newStatus)) return;

    const item = findSubItem(active.id);
    if (!item || item.boardStatus === newStatus) return;

    updateSubtaskBoard(item.taskId, item._id, { boardStatus: newStatus });
  }, [findSubItem, updateSubtaskBoard]);

  const handleAddToBoard = useCallback((taskId, subtaskId) => {
    updateSubtaskBoard(taskId, subtaskId, { boardStatus: 'todo' });
  }, [updateSubtaskBoard]);

  const handleRemoveFromBoard = useCallback((taskId, subtaskId) => {
    updateSubtaskBoard(taskId, subtaskId, { boardStatus: null });
  }, [updateSubtaskBoard]);

  const handleUpdateCard = useCallback((taskId, subtaskId, data) => {
    updateSubtaskBoard(taskId, subtaskId, data);
  }, [updateSubtaskBoard]);

  const handleAddNote = useCallback((taskId, subtaskId, text) => {
    updateSubtaskBoard(taskId, subtaskId, { addNote: text });
  }, [updateSubtaskBoard]);

  const totalOnBoard = boardItems.todo.length + boardItems.inprogress.length + boardItems.done.length;

  return (
    <div className={styles.boardContainer}>
      <div className={styles.boardHeader}>
        <div className={styles.boardTitle}>
          <i className="fas fa-columns" />
          <span>לוח עבודה</span>
          <span className={styles.boardCount}>{totalOnBoard} תתי-משימות</span>
        </div>
        <button className={styles.poolBtn} onClick={() => setPoolOpen(!poolOpen)}>
          <i className="fas fa-plus-circle" />
          הוסף מהמאגר
          {poolItems.length > 0 && <span className={styles.poolBadge}>{poolItems.length}</span>}
        </button>
      </div>

      <div className={styles.boardBody}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className={styles.columnsGrid}>
            {COLUMNS.map((col) => (
              <BoardColumn
                key={col.id}
                column={col}
                items={boardItems[col.id]}
                onEditCard={setEditingCard}
                onRemove={handleRemoveFromBoard}
                editingCard={editingCard}
                onUpdateCard={handleUpdateCard}
                onCloseEdit={() => setEditingCard(null)}
                onAddNote={handleAddNote}
              />
            ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {activeItem ? <BoardCard item={activeItem} isOverlay /> : null}
          </DragOverlay>
        </DndContext>

        {poolOpen && (
          <SubtaskPool
            items={poolItems}
            onAdd={handleAddToBoard}
            onClose={() => setPoolOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
