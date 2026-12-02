import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import styles from './Settings.module.css';

const API_URL = 'http://localhost:5000';

function Settings() {
  const { user, loading, checkAuth, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [groupName, setGroupName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setGroupName(user?.groupName ?? '');
  }, [user?.groupName]);

  const originalGroup = user?.groupName ?? '';
  const hasChanges = groupName.trim() !== originalGroup;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!user || saving || !hasChanges) return;

    const normalizedGroup = groupName.trim();
    if (normalizedGroup.length > 50) {
      setError('Назва групи не може перевищувати 50 символів.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_URL}/auth/profile`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupName: normalizedGroup }),
      });
      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Не вдалося зберегти зміни.');
      }

      setGroupName(result.user?.groupName ?? normalizedGroup);
      await checkAuth();
      setSuccess('Навчальну групу успішно оновлено.');
    } catch (err) {
      setError(err.message || 'Помилка з’єднання із сервером.');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError('');
    try {
      await logout();
    } catch (err) {
      setError(err.message || 'Не вдалося вийти з облікового запису.');
      setLoggingOut(false);
    }
  }

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <h1>Налаштування</h1>
        <p>Керуй профілем та зовнішнім виглядом StudyFlow.</p>
      </header>

      {loading ? (
        <p className={styles.message}>Завантаження профілю…</p>
      ) : !user ? (
        <p className={styles.message}>Не вдалося отримати дані профілю. Увійди в обліковий запис повторно.</p>
      ) : (
        <div className={styles.settingsList}>
          <section className={styles.card}>
            <div className={styles.cardHeading}>
              <h2>Особистий профіль</h2>
              <p>Ім’я, пошта та фото синхронізуються з Google.</p>
            </div>

            <div className={styles.profile}>
              {user.avatarUrl ? (
                <img className={styles.avatar} src={user.avatarUrl} alt="Аватар користувача" referrerPolicy="no-referrer" />
              ) : (
                <div className={styles.avatarFallback} aria-hidden="true">
                  {(user.fullName || user.email || '?').charAt(0).toUpperCase()}
                </div>
              )}
              <div className={styles.profileInfo}>
                <strong>{user.fullName || 'Користувач'}</strong>
                <span>{user.email}</span>
              </div>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              <label className={styles.field}>
                <span>Навчальна група</span>
                <input
                  type="text"
                  value={groupName}
                  maxLength={50}
                  onChange={(event) => {
                    setGroupName(event.target.value);
                    setError('');
                    setSuccess('');
                  }}
                  placeholder="Наприклад, КІУКІ-23-3"
                  disabled={saving}
                />
                <small>Можна залишити порожнім. Максимум 50 символів.</small>
              </label>

              {error && <p className={styles.error} role="alert">{error}</p>}
              {success && <p className={styles.success} role="status">{success}</p>}

              <div className={styles.actions}>
                <button className={styles.saveButton} type="submit" disabled={saving || !hasChanges}>
                  {saving ? 'Збереження…' : 'Зберегти зміни'}
                </button>
              </div>
            </form>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHeading}>
              <h2>Зовнішній вигляд</h2>
              <p>Обери тему, у якій тобі зручніше працювати.</p>
            </div>

            <div className={styles.themeRow}>
              <div className={styles.themeInfo}>
                <strong>{theme === 'dark' ? 'Темна тема' : 'Світла тема'}</strong>
                <span>Вибір зберігається автоматично на цьому пристрої.</span>
              </div>
              <button
                type="button"
                className={styles.themeButton}
                onClick={toggleTheme}
                aria-pressed={theme === 'dark'}
              >
                <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
                {theme === 'dark' ? 'Увімкнути світлу' : 'Увімкнути темну'}
              </button>
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHeading}>
              <h2>Обліковий запис</h2>
              <p>Завершення поточного сеансу StudyFlow.</p>
            </div>
            <div className={styles.actions}>
              <button className={styles.logoutButton} type="button" onClick={handleLogout} disabled={loggingOut}>
                {loggingOut ? 'Вихід…' : 'Вийти з облікового запису'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

export default Settings;
