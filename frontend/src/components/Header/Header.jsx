import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import styles from './Header.module.css';

function Header() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Не вдалося вийти із системи:', error);
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.logo}>
        Study<span>Flow</span>
      </div>

      <div className={styles.rightSection}>
        <p className={styles.subtitle}>
          Твій персональний навчальний простір
        </p>

        {user && (
          <div className={styles.profile}>
            <button
              className={styles.profileButton}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
            >
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt="Аватар користувача"
                  className={styles.avatar}
                />
              ) : (
                <div className={styles.avatarPlaceholder}>
                  {user.fullName?.charAt(0).toUpperCase()}
                </div>
              )}

              <span className={styles.userName}>
                {user.fullName}
              </span>

              <span className={styles.arrow}>
                {menuOpen ? '▲' : '▼'}
              </span>
            </button>

            {menuOpen && (
              <div className={styles.dropdown}>
                <div className={styles.userInfo}>
                  <strong>{user.fullName}</strong>
                  <span>{user.email}</span>
                </div>

                <div className={styles.divider} />

                <button
                  className={styles.logoutButton}
                  onClick={handleLogout}
                >
                  Вийти з акаунта
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;
