import { translateStatus } from '../../utils/statusHelpers';
import styles from './StatusPill.module.css';

const statusClassMap = {
  Completed: styles.completed,
  'In Progress': styles.inProgress,
  Stuck: styles.stuck,
  Pending: styles.pending,
};

export default function StatusPill({ status }) {
  return (
    <span className={`${styles.pill} ${statusClassMap[status] || styles.pending}`}>
      {translateStatus(status)}
    </span>
  );
}
