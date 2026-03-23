import styles from './FilterBar.module.css';

const HEBREW_MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'הכל', icon: 'fa-border-all' },
  { value: 'Pending', label: 'ממתין', icon: 'fa-clock' },
  { value: 'In Progress', label: 'בביצוע', icon: 'fa-spinner' },
  { value: 'Completed', label: 'הושלם', icon: 'fa-check-circle' },
  { value: 'Stuck', label: 'תקוע', icon: 'fa-exclamation-triangle' },
];

export default function FilterBar({ filters, onFilterChange, onReset }) {
  const handleChange = (field, value) => {
    onFilterChange((prev) => ({ ...prev, [field]: value }));
  };

  const handleMonthPrev = () => {
    const m = filters.month === -1 ? new Date().getMonth() : filters.month;
    const y = filters.year;
    const d = new Date(y, m - 1);
    onFilterChange((prev) => ({ ...prev, month: d.getMonth(), year: d.getFullYear() }));
  };

  const handleMonthNext = () => {
    const m = filters.month === -1 ? new Date().getMonth() : filters.month;
    const y = filters.year;
    const d = new Date(y, m + 1);
    onFilterChange((prev) => ({ ...prev, month: d.getMonth(), year: d.getFullYear() }));
  };

  const handleMonthAll = () => {
    onFilterChange((prev) => ({ ...prev, month: -1 }));
  };

  const isMonthAll = filters.month === -1;

  return (
    <div className={styles.filtersBar}>
      {/* Search */}
      <div className={styles.searchBox}>
        <i className={`fas fa-search ${styles.searchIcon}`} />
        <input
          type="text"
          placeholder="סריקת משימות..."
          value={filters.search}
          onChange={(e) => handleChange('search', e.target.value)}
          className={styles.searchInput}
        />
        {filters.search && (
          <button className={styles.searchClear} onClick={() => handleChange('search', '')}>
            <i className="fas fa-times" />
          </button>
        )}
        <div className={styles.searchScanline} />
      </div>

      {/* Month Picker */}
      <div className={styles.monthPicker}>
        <button
          className={`${styles.monthBtn} ${isMonthAll ? styles.monthBtnActive : ''}`}
          onClick={handleMonthAll}
        >
          הכל
        </button>
        <div className={styles.monthNav}>
          <button className={styles.monthArrow} onClick={handleMonthPrev}>
            <i className="fas fa-chevron-right" />
          </button>
          <span className={`${styles.monthLabel} ${isMonthAll ? styles.monthLabelDim : ''}`}>
            {HEBREW_MONTHS[filters.month === -1 ? new Date().getMonth() : filters.month]} {filters.year}
          </span>
          <button className={styles.monthArrow} onClick={handleMonthNext}>
            <i className="fas fa-chevron-left" />
          </button>
        </div>
      </div>

      {/* Status Pills */}
      <div className={styles.statusPills}>
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            className={`${styles.pill} ${filters.status === opt.value ? styles.pillActive : ''}`}
            onClick={() => handleChange('status', opt.value)}
            data-status={opt.value}
          >
            <i className={`fas ${opt.icon}`} />
            <span>{opt.label}</span>
          </button>
        ))}
      </div>

      {/* Reset */}
      <button className={styles.resetBtn} onClick={onReset} title="אפס סינון">
        <i className="fas fa-redo-alt" />
      </button>
    </div>
  );
}
