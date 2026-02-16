import { useState, useCallback, useEffect } from 'react';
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
    isModalOpen,
  } = useTasks();

  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, edgeId: null });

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
    // edgeId format: "fromId-toId"
    const fromId = parts[0];
    const toId = parts.slice(1).join('-'); // ObjectIds may contain hyphens? No, they don't, but let's be safe
    await removeDependency(toId, fromId);
    setContextMenu({ visible: false, x: 0, y: 0, edgeId: null });
  }, [contextMenu.edgeId, removeDependency]);

  const hideContextMenu = useCallback(() => {
    setContextMenu({ visible: false, x: 0, y: 0, edgeId: null });
  }, []);

  const { containerRef, autoLayout, setHoverEnabled } = useVisNetwork({
    tasks,
    onDoubleClick: handleDoubleClick,
    onAddDependency: handleAddDep,
    onReconnectDependency: handleReconnect,
    onPositionUpdate: handlePositionUpdate,
    onBulkPositionUpdate: handleBulkPositionUpdate,
    onEdgeRightClick: handleEdgeRightClick,
  });

  // Expose autoLayout to parent
  useEffect(() => {
    if (onAutoLayoutReady) onAutoLayoutReady(autoLayout);
  }, [autoLayout, onAutoLayoutReady]);

  // Disable hover when modal is open
  useEffect(() => {
    setHoverEnabled(!isModalOpen);
  }, [isModalOpen, setHoverEnabled]);

  return (
    <>
      <div ref={containerRef} className={styles.network} onClick={hideContextMenu} />
      <div className={styles.hintText}>
        <i className="fas fa-mouse-pointer"></i>
        {' '}גרירה רגילה להזזה | <b>לחצן ימני (גרירה):</b> יצירת חץ בין משימות / גרירת ראש חץ ליעד חדש | דאבל-קליק לעריכה
      </div>
      <ContextMenu
        visible={contextMenu.visible}
        x={contextMenu.x}
        y={contextMenu.y}
        onDelete={handleDeleteEdge}
        onClose={hideContextMenu}
      />
    </>
  );
}
