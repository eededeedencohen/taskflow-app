import { useState, useCallback } from 'react';
import { useTasks } from '../hooks/useTasks';
import Header from '../components/layout/Header';
import StatsPanel from '../components/table/StatsPanel';
import FilterBar from '../components/table/FilterBar';
import TaskTable from '../components/table/TaskTable';
import TaskModal from '../components/modal/TaskModal';
import TaskGraphModal from '../components/table/TaskGraphModal';
import styles from '../components/table/TaskTable.module.css';

const now = new Date();

const defaultFilters = {
  search: '',
  status: 'all',
  month: -1,
  year: now.getFullYear(),
};

export default function TablePage() {
  const { tasks } = useTasks();
  const [filters, setFilters] = useState(defaultFilters);
  const [graphTaskId, setGraphTaskId] = useState(null);

  const handleReset = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  return (
    <>
      <Header />
      <div className={styles.mainContainer}>
        <StatsPanel tasks={tasks} />
        <FilterBar filters={filters} onFilterChange={setFilters} onReset={handleReset} />
        <TaskTable filters={filters} onShowGraph={setGraphTaskId} />
      </div>
      <TaskModal />
      {graphTaskId && (
        <TaskGraphModal taskId={graphTaskId} onClose={() => setGraphTaskId(null)} />
      )}
    </>
  );
}
