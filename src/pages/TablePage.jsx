import { useState, useCallback } from 'react';
import Header from '../components/layout/Header';
import FilterBar from '../components/table/FilterBar';
import TaskTable from '../components/table/TaskTable';
import TaskModal from '../components/modal/TaskModal';
import styles from '../components/table/TaskTable.module.css';

const defaultFilters = {
  search: '',
  status: 'all',
  shape: 'all',
  dateStart: '',
  dateEnd: '',
};

export default function TablePage() {
  const [filters, setFilters] = useState(defaultFilters);

  const handleReset = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  return (
    <>
      <Header />
      <div className={styles.mainContainer}>
        <FilterBar filters={filters} onFilterChange={setFilters} onReset={handleReset} />
        <TaskTable filters={filters} />
      </div>
      <TaskModal />
    </>
  );
}
