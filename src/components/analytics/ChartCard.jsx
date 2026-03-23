import styles from './ChartCard.module.css';

export default function ChartCard({ title, icon, children, className = '' }) {
  return (
    <div className={`${styles.card} ${className}`}>
      {title && (
        <div className={styles.cardHeader}>
          {icon && <i className={`fas ${icon}`} />}
          <span>{title}</span>
        </div>
      )}
      <div className={styles.cardBody}>
        {children}
      </div>
    </div>
  );
}
