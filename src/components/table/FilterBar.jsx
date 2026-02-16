import styles from './FilterBar.module.css';

export default function FilterBar({ filters, onFilterChange, onReset }) {
  const handleChange = (field, value) => {
    onFilterChange({ ...filters, [field]: value });
  };

  return (
    <div className={`${styles.filtersBar} glass`}>
      <div className={styles.filterGroup}>
        <i className={`fas fa-search ${styles.searchIcon}`}></i>
        <input
          type="text"
          placeholder="חיפוש חופשי..."
          value={filters.search}
          onChange={(e) => handleChange('search', e.target.value)}
        />
      </div>

      <div className={styles.filterGroup}>
        <label>סטטוס:</label>
        <select
          value={filters.status}
          onChange={(e) => handleChange('status', e.target.value)}
        >
          <option value="all">הכל</option>
          <option value="Pending">ממתין</option>
          <option value="In Progress">בביצוע</option>
          <option value="Completed">הושלם</option>
          <option value="Stuck">תקוע</option>
        </select>
      </div>

      <div className={styles.filterGroup}>
        <label>סוג:</label>
        <select
          value={filters.shape}
          onChange={(e) => handleChange('shape', e.target.value)}
        >
          <option value="all">הכל</option>
          <option value="box">רגיל (Box)</option>
          <option value="ellipse">עיגול</option>
          <option value="diamond">יהלום</option>
          <option value="database">DB</option>
        </select>
      </div>

      <div className={styles.filterGroup}>
        <label>מתאריך:</label>
        <input
          type="date"
          value={filters.dateStart}
          onChange={(e) => handleChange('dateStart', e.target.value)}
        />
      </div>

      <div className={styles.filterGroup}>
        <label>עד תאריך:</label>
        <input
          type="date"
          value={filters.dateEnd}
          onChange={(e) => handleChange('dateEnd', e.target.value)}
        />
      </div>

      <button className="btn-secondary" onClick={onReset} style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
        ניקוי
      </button>
    </div>
  );
}
