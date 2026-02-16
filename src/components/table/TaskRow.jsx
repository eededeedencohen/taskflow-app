import StatusPill from '../common/StatusPill';
import { formatDateHebrew } from '../../utils/dateHelpers';
import styles from './TaskTable.module.css';

export default function TaskRow({ task, allTasks, onEdit }) {
  const today = new Date().toISOString().split('T')[0];
  const deadlineStr = task.deadline ? new Date(task.deadline).toISOString().split('T')[0] : '';
  const isOverdue = deadlineStr && deadlineStr < today && task.status !== 'Completed';

  const deps = task.dependencies || [];
  const depsHtml = deps.length > 0
    ? deps.map((dep) => {
        const depId = typeof dep === 'object' ? dep._id : dep;
        const depTask = allTasks.find((t) => t._id === depId);
        const name = depTask
          ? depTask.name.substring(0, 10) + '..'
          : depId.slice(-6);
        return (
          <span
            key={depId}
            className={styles.depTag}
            title={depTask?.name || depId}
          >
            #{name}
          </span>
        );
      })
    : <span style={{ color: '#666' }}>-</span>;

  return (
    <tr
      className={isOverdue ? styles.overdue : ''}
      onDoubleClick={() => onEdit(task._id)}
    >
      <td><strong>#{task._id.slice(-6)}</strong></td>
      <td>
        <div className={styles.taskName}>{task.name}</div>
        <div className={styles.taskDesc}>{task.description || ''}</div>
      </td>
      <td><StatusPill status={task.status} /></td>
      <td>{formatDateHebrew(task.startDate)}</td>
      <td>{formatDateHebrew(task.deadline)}</td>
      <td>{task.estimatedHours || 0}</td>
      <td>{depsHtml}</td>
      <td>
        <button
          className="btn-secondary"
          style={{ padding: '4px 10px', fontSize: '0.8rem' }}
          onClick={() => onEdit(task._id)}
        >
          <i className="fas fa-edit"></i>
        </button>
      </td>
    </tr>
  );
}
