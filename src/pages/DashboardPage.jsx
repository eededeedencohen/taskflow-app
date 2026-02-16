import { useRef, useCallback } from 'react';
import Header from '../components/layout/Header';
import GraphView from '../components/graph/GraphView';
import TaskModal from '../components/modal/TaskModal';

export default function DashboardPage() {
  const autoLayoutRef = useRef(null);

  const handleAutoLayoutReady = useCallback((fn) => {
    autoLayoutRef.current = fn;
  }, []);

  const handleAutoLayout = useCallback(() => {
    if (autoLayoutRef.current) autoLayoutRef.current();
  }, []);

  return (
    <>
      <Header onAutoLayout={handleAutoLayout} />
      <GraphView onAutoLayoutReady={handleAutoLayoutReady} />
      <TaskModal />
    </>
  );
}
