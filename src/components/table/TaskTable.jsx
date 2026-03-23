import { useState, useMemo } from 'react';
import { useTasks } from '../../hooks/useTasks';
import TaskRow from './TaskRow';
import styles from './TaskTable.module.css';

export default function TaskTable({ filters, onShowGraph }) {
  const { tasks, openModal } = useTasks();
  const [sortConfig, setSortConfig] = useState({ key: 'deadline', direction: 'asc' });

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const sortIcon = (key) => {
    if (sortConfig.key !== key) return 'fa-sort';
    return sortConfig.direction === 'asc' ? 'fa-sort-up' : 'fa-sort-down';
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

    // Month filter
    if (filters.month !== -1) {
      result = result.filter((t) => {
        if (!t.deadline) return false;
        const d = new Date(t.deadline);
        return d.getMonth() === filters.month && d.getFullYear() === filters.year;
      });
    }

    // Sort
    const { key, direction } = sortConfig;
    const dir = direction === 'asc' ? 1 : -1;
    result.sort((a, b) => {
      let valA = a[key] ?? '';
      let valB = b[key] ?? '';

      if (key === 'estimatedHours' || key === 'progress') {
        const numA = key === 'progress' ? getProgress(a) : (Number(valA) || 0);
        const numB = key === 'progress' ? getProgress(b) : (Number(valB) || 0);
        return (numA - numB) * dir;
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

  const columns = [
    { key: 'name', label: 'משימה', width: '38%' },
    { key: 'status', label: 'סטטוס', width: '12%' },
    { key: 'progress', label: 'התקדמות', width: '15%' },
    { key: 'deadline', label: 'דד-ליין', width: '13%' },
    { key: null, label: 'תלויות', width: '14%' },
    { key: null, label: '', width: '8%' },
  ];

  return (
    <div className={styles.tableWrapper}>
      <div className={styles.tableScanline} />

      {filteredAndSorted.length === 0 ? (
        <div className={styles.noResults}>
          <i className="fas fa-search" style={{ fontSize: '1.5rem', marginBottom: 8 }} />
          <span>לא נמצאו משימות התואמות את הסינון</span>
        </div>
      ) : (
        <>
          <div className={styles.tableHeader}>
            {columns.map((col, i) => (
              <div
                key={i}
                className={`${styles.headerCell} ${col.key ? styles.sortable : ''}`}
                style={{ width: col.width }}
                onClick={col.key ? () => handleSort(col.key) : undefined}
              >
                {col.label}
                {col.key && <i className={`fas ${sortIcon(col.key)} ${styles.sortIcon}`} />}
              </div>
            ))}
          </div>

          <div className={styles.tableBody}>
            {filteredAndSorted.map((task, index) => (
              <TaskRow
                key={task._id}
                task={task}
                allTasks={tasks}
                onEdit={openModal}
                onShowGraph={onShowGraph}
                index={index}
              />
            ))}
          </div>

          <div className={styles.tableFooter}>
            <span className={styles.resultCount}>
              <i className="fas fa-database" /> {filteredAndSorted.length} משימות
            </span>
          </div>
        </>
      )}
    </div>
  );
}

function getProgress(task) {
  const subs = task.subtasks || [];
  if (subs.length === 0) return 0;
  return Math.round((subs.filter((s) => s.isCompleted).length / subs.length) * 100);
}
