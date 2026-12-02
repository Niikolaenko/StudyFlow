import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import styles from './Login.module.css';

function Login() {
  const { user, loading, loginWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();

  const authError = searchParams.get('error');

  if (loading) {
    return (
      <div className={styles.loading}>
        Завантаження...
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <main className={styles.container}>
      <div className={styles.card}>
        <div className={styles.logo}>
          StudyFlow
        </div>

        <h1 className={styles.title}>
          Ласкаво просимо!
        </h1>

        <p className={styles.description}>
          Увійдіть до StudyFlow, щоб керувати
          навчальними завданнями, дедлайнами
          та прогресом.
        </p>

        {authError && (
          <div className={styles.error}>
            Не вдалося увійти через Google.
            Спробуйте ще раз.
          </div>
        )}

        <button
          type="button"
          className={styles.googleButton}
          onClick={loginWithGoogle}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 48 48"
            aria-hidden="true"
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6c4.51-4.18 7.06-10.34 7.06-17.65Z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.45-4.88 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
            />
          </svg>

          Увійти через Google
        </button>

        <p className={styles.note}>
          Використовуйте університетську
          електронну адресу @nure.ua.
        </p>

        <div className={styles.footer}>
          StudyFlow — організуй своє навчання
        </div>
      </div>
    </main>
  );
}

export default Login;
