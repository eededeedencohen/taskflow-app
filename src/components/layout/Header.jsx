import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import styles from './Header.module.css';

const THEME_META = {
  dark:     { icon: 'fas fa-moon',               label: 'כהה' },
  light:    { icon: 'fas fa-sun',                label: 'בהיר' },
  midnight: { icon: 'fas fa-star-and-crescent',  label: 'חצות' },
};

const NAV_ITEMS = [
  { path: '/dashboard', icon: 'fas fa-project-diagram', label: 'גרף' },
  { path: '/table',     icon: 'fas fa-table',           label: 'טבלה' },
  { path: '/board',     icon: 'fas fa-columns',         label: 'לוח' },
  { path: '/analytics', icon: 'fas fa-chart-bar',       label: 'ניתוח' },
];

export default function Header({ onAutoLayout }) {
  const { user, logout } = useAuth();
  const { openModal } = useTasks();
  const { theme, cycleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const isDashboard = location.pathname === '/dashboard';
  const meta = THEME_META[theme] || THEME_META.dark;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className={`${styles.topBar} glass`}>
      <nav className={styles.navPills}>
        {NAV_ITEMS.map((item) => (
          <button
            key={item.path}
            className={`${styles.navPill} ${location.pathname === item.path ? styles.navPillActive : ''}`}
            onClick={() => navigate(item.path)}
          >
            <i className={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className={styles.logo}>
        TaskFlow <i className="fas fa-bezier-curve"></i>
      </div>

      <div className={styles.controls}>
        <span className={styles.userDisplay}>{user?.name || 'אורח'}</span>

        <button
          className={styles.themeBtn}
          onClick={cycleTheme}
          title={`ערכת נושא: ${meta.label}`}
        >
          <i className={meta.icon} />
        </button>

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
