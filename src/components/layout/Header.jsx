import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTasks } from '../../hooks/useTasks';
import styles from './Header.module.css';

export default function Header({ onAutoLayout }) {
  const { user, logout } = useAuth();
  const { openModal } = useTasks();
  const navigate = useNavigate();
  const location = useLocation();

  const isDashboard = location.pathname === '/dashboard';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className={`${styles.topBar} glass`}>
      {isDashboard ? (
        <button className="btn-primary" onClick={() => navigate('/table')}>
          <i className="fas fa-table"></i> תצוגת טבלה
        </button>
      ) : (
        <button className="btn-primary" onClick={() => navigate('/dashboard')}>
          <i className="fas fa-project-diagram"></i> תצוגת גרף
        </button>
      )}

      <div className={styles.logo}>
        TaskFlow <i className="fas fa-bezier-curve"></i>
      </div>

      <div className={styles.controls}>
        <span className={styles.userDisplay}>{user?.name || 'אורח'}</span>
        {isDashboard && onAutoLayout && (
          <button
            className="btn-secondary"
            onClick={onAutoLayout}
            title="סדר את הגרף מחדש משמאל לימין"
          >
            <i className="fas fa-stream"></i> סדר אוטומטי
          </button>
        )}
        <button className="btn-secondary" onClick={() => openModal('NEW')}>
          + משימה חדשה
        </button>
        <button className="btn-danger" onClick={handleLogout}>
          <i className="fas fa-sign-out-alt"></i>
        </button>
      </div>
    </header>
  );
}
