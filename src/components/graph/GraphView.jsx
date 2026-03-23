import { useState, useCallback, useEffect, useRef } from 'react';
import { useTasks } from '../../hooks/useTasks';
import useVisNetwork from './useVisNetwork';
import ContextMenu from './ContextMenu';
import styles from './GraphView.module.css';

export default function GraphView({ onAutoLayoutReady }) {
  const {
    tasks,
    openModal,
    addDependency,
    removeDependency,
    updatePosition,
    bulkUpdatePositions,
    updateGroupName,
    createTaskFast,
    deleteTaskFast,
    isModalOpen,
  } = useTasks();

  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, edgeId: null });
  const [groupNameEdit, setGroupNameEdit] = useState(null);
  const groupNameInputRef = useRef(null);

  const handleDoubleClick = useCallback((nodeId) => {
    openModal(nodeId);
  }, [openModal]);

  const handleAddDep = useCallback(async (fromId, toId) => {
    await addDependency(toId, fromId);
  }, [addDependency]);

  const handleReconnect = useCallback(async (edgeId, fromId, oldToId, newToId) => {
    await removeDependency(oldToId, fromId);
    await addDependency(newToId, fromId);
  }, [addDependency, removeDependency]);

  const handlePositionUpdate = useCallback((taskId, x, y) => {
    updatePosition(taskId, x, y);
  }, [updatePosition]);

  const handleBulkPositionUpdate = useCallback((positions) => {
    bulkUpdatePositions(positions);
  }, [bulkUpdatePositions]);

  const handleEdgeRightClick = useCallback((edgeId, clientX, clientY) => {
    setContextMenu({ visible: true, x: clientX, y: clientY, edgeId });
  }, []);

  const handleDeleteEdge = useCallback(async () => {
    if (!contextMenu.edgeId) return;
    const parts = contextMenu.edgeId.split('-');
    const fromId = parts[0];
    const toId = parts.slice(1).join('-');
    await removeDependency(toId, fromId);
    setContextMenu({ visible: false, x: 0, y: 0, edgeId: null });
  }, [contextMenu.edgeId, removeDependency]);

  const hideContextMenu = useCallback(() => {
    setContextMenu({ visible: false, x: 0, y: 0, edgeId: null });
  }, []);

  // Auto-suggest group name from root task (no in-group incoming deps)
  const handleGroupLabelClick = useCallback((labelInfo) => {
    let suggestedName = labelInfo.currentName;
    if (!suggestedName) {
      const clusterTasks = tasks.filter((t) => labelInfo.nodeIds.includes(t._id));
      const nodeIdSet = new Set(labelInfo.nodeIds);
      const hasIncomingInGroup = new Set();
      clusterTasks.forEach((t) => {
        (t.dependencies || []).forEach((d) => {
          const depId = typeof d === 'object' ? d._id : d;
          if (nodeIdSet.has(depId)) hasIncomingInGroup.add(t._id);
        });
      });
      const roots = clusterTasks.filter((t) => !hasIncomingInGroup.has(t._id));
      roots.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      suggestedName = roots[0]?.name || clusterTasks[0]?.name || '';
    }
    setGroupNameEdit({ nodeIds: labelInfo.nodeIds, currentName: suggestedName });
  }, [tasks]);

  const handleGroupNameSave = useCallback((nodeIds, newName) => {
    if (newName.trim()) {
      updateGroupName(nodeIds, newName.trim());
    }
    setGroupNameEdit(null);
  }, [updateGroupName]);

  const handlePasteTasks = useCallback((copiedTasks, viewCenter) => {
    const offset = 80;
    copiedTasks.forEach((t, i) => {
      createTaskFast({
        name: t.name,
        status: t.status,
        description: t.description,
        deadline: t.deadline,
        startDate: t.startDate,
        endDate: t.endDate,
        subtasks: t.subtasks,
        shape: t.shape,
        estimatedHours: t.estimatedHours,
        groupName: t.groupName,
        position: {
          x: viewCenter.x + offset * (i + 1),
          y: viewCenter.y + offset * (i + 1),
        },
      });
    });
  }, [createTaskFast]);

  const handleDeleteTasks = useCallback((taskIds) => {
    taskIds.forEach((id) => deleteTaskFast(id));
  }, [deleteTaskFast]);

  const { containerRef, autoLayout, setHoverEnabled } = useVisNetwork({
    tasks,
    onDoubleClick: handleDoubleClick,
    onAddDependency: handleAddDep,
    onReconnectDependency: handleReconnect,
    onPositionUpdate: handlePositionUpdate,
    onBulkPositionUpdate: handleBulkPositionUpdate,
    onEdgeRightClick: handleEdgeRightClick,
    onGroupLabelClick: handleGroupLabelClick,
    onPasteTasks: handlePasteTasks,
    onDeleteTasks: handleDeleteTasks,
  });

  useEffect(() => {
    if (onAutoLayoutReady) onAutoLayoutReady(autoLayout);
  }, [autoLayout, onAutoLayoutReady]);

  useEffect(() => {
    setHoverEnabled(!isModalOpen);
  }, [isModalOpen, setHoverEnabled]);

  return (
    <>
      <div ref={containerRef} className={styles.network} onClick={hideContextMenu} />
      <div className={styles.hintText}>
        <i className="fas fa-mouse-pointer"></i>
        {' '}גרירה רגילה להזזה | <b>לחצן ימני:</b> יצירת חץ / גרירת קבוצה | דאבל-קליק לעריכה | דאבל-קליק על קבוצה למזעור
      </div>
      <ContextMenu
        visible={contextMenu.visible}
        x={contextMenu.x}
        y={contextMenu.y}
        onDelete={handleDeleteEdge}
        onClose={hideContextMenu}
      />
      {groupNameEdit && (
        <div
          className={styles.groupNameOverlay}
          onClick={() => setGroupNameEdit(null)}
        >
          <div className={styles.groupNameModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.groupNameModalHeader}>
              <div className={styles.groupNameModalIcon}>
                <i className="fas fa-pen" />
              </div>
              <span className={styles.groupNameModalTitle}>עריכת שם קבוצה</span>
            </div>
            <div className={styles.groupNameModalBody}>
              <textarea
                ref={groupNameInputRef}
                className={styles.groupNameInput}
                autoFocus
                rows={2}
                defaultValue={groupNameEdit.currentName}
                placeholder="הכנס שם לקבוצה..."
                dir="rtl"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleGroupNameSave(groupNameEdit.nodeIds, e.target.value);
                  }
                  if (e.key === 'Escape') {
                    setGroupNameEdit(null);
                  }
                }}
              />
            </div>
            <div className={styles.groupNameModalFooter}>
              <button
                className={styles.groupNameBtnSave}
                onClick={() => {
                  handleGroupNameSave(groupNameEdit.nodeIds, groupNameInputRef.current?.value || '');
                }}
              >
                שמירה
              </button>
              <button
                className={styles.groupNameBtnCancel}
                onClick={() => setGroupNameEdit(null)}
              >
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
