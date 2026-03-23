import { useState, useMemo } from 'react';
import styles from './SubtaskPool.module.css';

export default function SubtaskPool({ items, onAdd, onClose }) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.trim().toLowerCase();
    return items.filter(
      (s) => s.name.toLowerCase().includes(q) || s.taskName.toLowerCase().includes(q)
    );
  }, [items, search]);

  // Group by parent task
  const grouped = useMemo(() => {
    const map = {};
    filtered.forEach((item) => {
      if (!map[item.taskId]) map[item.taskId] = { taskName: item.taskName, subs: [] };
      map[item.taskId].subs.push(item);
    });
    return Object.entries(map);
  }, [filtered]);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        <div className={styles.panelHeader}>
          <div className={styles.panelTitle}>
            <i className="fas fa-archive" />
            <span>מאגר תתי-משימות</span>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <i className="fas fa-times" />
          </button>
        </div>

        <div className={styles.searchWrap}>
          <i className="fas fa-search" />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="חיפוש..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        </div>

        <div className={styles.poolList}>
          {grouped.length === 0 && (
            <div className={styles.emptyMsg}>
              <i className="fas fa-check-double" />
              <span>כל תתי-המשימות כבר בלוח</span>
            </div>
          )}
          {grouped.map(([taskId, group]) => (
            <div key={taskId} className={styles.taskGroup}>
              <div className={styles.groupLabel}>
                <i className="fas fa-tasks" />
                {group.taskName}
              </div>
              {group.subs.map((sub) => (
                <div key={sub._id} className={styles.poolItem}>
                  <div className={styles.poolItemInfo}>
                    <span className={styles.poolItemName}>{sub.name}</span>
                    {sub.isCompleted && <span className={styles.doneMark}>✓ הושלם</span>}
                  </div>
                  <button
                    className={styles.addBtn}
                    onClick={() => onAdd(sub.taskId, sub._id)}
                    title="הוסף ללוח"
                  >
                    <i className="fas fa-plus" />
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
