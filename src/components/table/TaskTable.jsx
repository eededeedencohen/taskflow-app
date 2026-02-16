import { useState, useMemo } from 'react';
import { useTasks } from '../../hooks/useTasks';
import TaskRow from './TaskRow';
import styles from './TaskTable.module.css';

export default function TaskTable({ filters }) {
  const { tasks, openModal } = useTasks();
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const filteredAndSorted = useMemo(() => {
    let result = [...tasks];

    // Text search
    if (filters.search) {
      const search = filters.search.toLowerCase();
      result = result.filter(
        (t) =>
          (t.name && t.name.toLowerCase().includes(search)) ||
          (t.description && t.description.toLowerCase().includes(search)) ||
          t._id.includes(search)
      );
    }

    // Status filter
    if (filters.status !== 'all') {
      result = result.filter((t) => t.status === filters.status);
    }

    // Shape filter
    if (filters.shape !== 'all') {
      result = result.filter((t) => t.shape === filters.shape);
    }

    // Date filter - uses deadline (fixed bug from original)
    if (filters.dateStart) {
      result = result.filter((t) => {
        if (!t.deadline) return false;
        return new Date(t.deadline) >= new Date(filters.dateStart);
      });
    }
    if (filters.dateEnd) {
      result = result.filter((t) => {
        if (!t.deadline) return false;
        return new Date(t.deadline) <= new Date(filters.dateEnd);
      });
    }

    // Sort
    const { key, direction } = sortConfig;
    const dir = direction === 'asc' ? 1 : -1;
    result.sort((a, b) => {
      let valA = a[key] ?? '';
      let valB = b[key] ?? '';

      if (key === 'estimatedHours') {
        return ((Number(valA) || 0) - (Number(valB) || 0)) * dir;
      }
      if (key === 'deadline' || key === 'startDate') {
        valA = valA ? new Date(valA).getTime() : 0;
        valB = valB ? new Date(valB).getTime() : 0;
        return (valA - valB) * dir;
      }
      return String(valA).localeCompare(String(valB)) * dir;
    });

    return result;
  }, [tasks, filters, sortConfig]);

  return (
    <div className={`${styles.tableWrapper} glass`}>
      {filteredAndSorted.length === 0 ? (
        <div className={styles.noResults}>לא נמצאו משימות התואמות את הסינון</div>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th onClick={() => handleSort('_id')}>ID <i className="fas fa-sort"></i></th>
              <th onClick={() => handleSort('name')} style={{ width: '30%' }}>שם המשימה <i className="fas fa-sort"></i></th>
              <th onClick={() => handleSort('status')}>סטטוס <i className="fas fa-sort"></i></th>
              <th onClick={() => handleSort('startDate')}>התחלה <i className="fas fa-sort"></i></th>
              <th onClick={() => handleSort('deadline')}>דד-ליין <i className="fas fa-sort"></i></th>
              <th onClick={() => handleSort('estimatedHours')}>שעות <i className="fas fa-sort"></i></th>
              <th>תלוי ב...</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.map((task) => (
              <TaskRow
                key={task._id}
                task={task}
                allTasks={tasks}
                onEdit={openModal}
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
