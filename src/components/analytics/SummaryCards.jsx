import AnimatedCounter from '../table/AnimatedCounter';
import styles from './SummaryCards.module.css';

const CARDS = [
  { key: 'total',      label: 'סה"כ משימות', icon: 'fa-layer-group',          color: '#3b82f6', rgb: '59,130,246' },
  { key: 'inProgress', label: 'בביצוע',       icon: 'fa-spinner',             color: '#f97316', rgb: '249,115,22' },
  { key: 'completed',  label: 'הושלמו',       icon: 'fa-check-circle',        color: '#22c55e', rgb: '34,197,94' },
  { key: 'stuck',      label: 'תקועות',       icon: 'fa-exclamation-triangle', color: '#ef4444', rgb: '239,68,68' },
  { key: 'overdue',    label: 'באיחור',       icon: 'fa-fire',                color: '#ef4444', rgb: '239,68,68' },
];

export default function SummaryCards({ data }) {
  return (
    <div className={styles.summaryRow}>
      {CARDS.map((card, i) => (
        <div
          key={card.key}
          className={`${styles.card} ${card.key === 'overdue' && data[card.key] > 0 ? styles.pulse : ''}`}
          style={{ '--card-color': card.color, '--card-rgb': card.rgb, animationDelay: `${i * 0.08}s` }}
        >
          <div className={styles.cardIcon}>
            <i className={`fas ${card.icon}`} />
          </div>
          <div className={styles.cardValue}>
            <AnimatedCounter value={data[card.key] || 0} />
          </div>
          <div className={styles.cardLabel}>{card.label}</div>
          <div className={styles.cardGlow} />
        </div>
      ))}

      <div className={styles.rateCard} style={{ animationDelay: `${CARDS.length * 0.08}s` }}>
        <div className={styles.rateRing}>
          <svg viewBox="0 0 100 100" className={styles.rateSvg}>
            <circle cx="50" cy="50" r="42" fill="none" stroke="var(--border-subtle)" strokeWidth="6" />
            <circle
              cx="50" cy="50" r="42" fill="none"
              stroke="var(--success)" strokeWidth="6" strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 42}`}
              strokeDashoffset={`${2 * Math.PI * 42 * (1 - (data.completionRate || 0) / 100)}`}
              className={styles.rateCircle}
            />
          </svg>
          <div className={styles.rateValue}>
            <AnimatedCounter value={data.completionRate || 0} />
            <span className={styles.ratePercent}>%</span>
          </div>
        </div>
        <div className={styles.rateLabel}>השלמה כללית</div>
      </div>
    </div>
  );
}
