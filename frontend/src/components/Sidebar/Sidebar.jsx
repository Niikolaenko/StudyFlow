import { NavLink } from 'react-router-dom';
import styles from './Sidebar.module.css';

const menuItems = [
  { id: 'dashboard', label: 'Дашборд', icon: '▦', path: '/' },
  { id: 'tasks', label: 'Завдання', icon: '☑', path: '/tasks' },
  { id: 'calendar', label: 'Календар', icon: '▣', path: '/calendar' },
  { id: 'subjects', label: 'Дисципліни', icon: '▤', path: '/subjects' },
  { id: 'settings', label: 'Налаштування', icon: '⚙', path: '/settings' },
];

function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <nav aria-label="Головна навігація">
        <ul className={styles.menu}>
          {menuItems.map((item) => (
            <li key={item.id}>
              <NavLink
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `${styles.menuItem} ${isActive ? styles.active : ''}`
                }
              >
                <span className={styles.icon} aria-hidden="true">
                  {item.icon}
                </span>

                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

export default Sidebar;
