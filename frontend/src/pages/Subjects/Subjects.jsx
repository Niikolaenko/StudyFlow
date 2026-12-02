import { useCallback, useEffect, useState } from 'react';
import styles from './Subjects.module.css';

const API_URL = 'http://localhost:5000';
const DEFAULT_COLOR = '#6C5CE7';
const EMPTY_FORM = { name: '', color: DEFAULT_COLOR, requiredWorkCount: '' };

function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [subjectToDelete, setSubjectToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadSubjects = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/api/subjects`, {
        credentials: 'include', signal,
      });
      const result = await response.json();
      if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Не вдалося завантажити дисципліни.');
      }
      const items = Array.isArray(result.data) ? result.data : result.data?.subjects;
      if (!Array.isArray(items)) {
        throw new Error('Сервер повернув некоректний список дисциплін.');
      }
      if (!signal?.aborted) setSubjects(items);
    } catch (err) {
      if (err.name !== 'AbortError' && !signal?.aborted) {
        setError(err.message || 'Помилка з’єднання із сервером.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadSubjects(controller.signal);
    return () => controller.abort();
  }, [loadSubjects]);

  useEffect(() => {
    if (!modalOpen && !subjectToDelete) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (subjectToDelete && !deleting) setSubjectToDelete(null);
        else if (modalOpen && !saving) setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, saving, subjectToDelete, deleting]);

  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setFormError('');
    setNotice('');
    setModalOpen(true);
  }

  function openEdit(subject) {
    setEditingId(subject.id);
    setForm({
      name: subject.name || '',
      color: /^#[0-9a-fA-F]{6}$/.test(subject.color || '') ? subject.color : DEFAULT_COLOR,
      requiredWorkCount: subject.requiredWorkCount == null ? '' : String(subject.requiredWorkCount),
    });
    setFormError('');
    setNotice('');
    setModalOpen(true);
  }

  function closeModal() {
    if (!saving) setModalOpen(false);
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormError('');
  }

  function openDelete(subject) {
    setSubjectToDelete(subject);
    setDeleteError('');
    setNotice('');
  }

  function closeDelete() {
    if (!deleting) {
      setSubjectToDelete(null);
      setDeleteError('');
    }
  }

  async function handleDelete() {
    if (!subjectToDelete || deleting) return;
    const subjectId = subjectToDelete.id;
    setDeleting(true);
    setDeleteError('');
    try {
      const response = await fetch(`${API_URL}/api/subjects/${subjectId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const result = await response.json();
      if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Не вдалося видалити дисципліну.');
      }
      setSubjectToDelete(null);
      setNotice('Дисципліну успішно видалено.');
      await loadSubjects();
    } catch (err) {
      setDeleteError(err.message || 'Помилка з’єднання із сервером.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const name = form.name.trim();
    if (!name || name.length > 150) {
      setFormError('Вкажи назву дисципліни довжиною від 1 до 150 символів.');
      return;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(form.color)) {
      setFormError('Обери коректний колір дисципліни.');
      return;
    }
    const countInput = form.requiredWorkCount.trim();
    const count = countInput === '' ? null : Number(countInput);
    if (count !== null && (!Number.isSafeInteger(count) || count < 0 || count > 2147483647)) {
      setFormError('Кількість робіт має бути цілим невід’ємним числом.');
      return;
    }

    setSaving(true);
    setFormError('');
    const isEditing = editingId !== null;
    try {
      const response = await fetch(
        `${API_URL}/api/subjects${isEditing ? `/${editingId}` : ''}`,
        {
          method: isEditing ? 'PUT' : 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, color: form.color, requiredWorkCount: count }),
        }
      );
      const result = await response.json();
      if (!response.ok || result.success === false) {
        const details = result.errors?.map((item) => item.msg).filter(Boolean).join(' ');
        throw new Error(details || result.message || 'Не вдалося зберегти дисципліну.');
      }
      setModalOpen(false);
      setNotice(isEditing ? 'Дисципліну успішно оновлено.' : 'Дисципліну успішно створено.');
      await loadSubjects();
    } catch (err) {
      setFormError(err.message || 'Помилка з’єднання із сервером.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <div>
          <h1>Мої дисципліни</h1>
          <p>Керуй навчальними предметами, доданими до StudyFlow.</p>
        </div>
        <div className={styles.headingActions}>
          {!loading && !error && <span className={styles.total}>Усього: {subjects.length}</span>}
          <button type="button" className={styles.primaryButton} onClick={openCreate}>
            + Додати дисципліну
          </button>
        </div>
      </header>

      {notice && <p className={styles.success} role="status">{notice}</p>}
      {loading && <p className={styles.message} role="status">Завантаження дисциплін…</p>}
      {!loading && error && (
        <div className={styles.message} role="alert">
          <p>{error}</p>
          <button type="button" className={styles.retry} onClick={() => loadSubjects()}>
            Спробувати ще раз
          </button>
        </div>
      )}
      {!loading && !error && subjects.length === 0 && (
        <div className={styles.empty}>
          <h2>Дисциплін поки немає</h2>
          <p>Натисни «Додати дисципліну», щоб створити першу.</p>
        </div>
      )}
      {!loading && !error && subjects.length > 0 && (
        <div className={styles.grid}>
          {subjects.map((subject) => (
            <article key={subject.id} className={styles.card}>
              <div className={styles.cardHeading}>
                <span
                  className={styles.color}
                  style={{ backgroundColor: /^#[0-9a-fA-F]{6}$/.test(subject.color || '') ? subject.color : DEFAULT_COLOR }}
                  aria-hidden="true"
                />
                <h2>{subject.name}</h2>
              </div>
              <p className={styles.detail}>
                {subject.requiredWorkCount == null
                  ? 'Кількість обов’язкових робіт не вказана'
                  : `Запланована кількість робіт: ${subject.requiredWorkCount}`}
              </p>
              <div className={styles.cardActions}>
                <button type="button" className={styles.editButton} onClick={() => openEdit(subject)}>
                  Редагувати
                </button>
                <button type="button" className={styles.deleteButton} onClick={() => openDelete(subject)}>
                  Видалити
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {subjectToDelete && (
        <div className={styles.modalBackdrop} onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeDelete();
        }}>
          <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="delete-subject-title">
            <div className={styles.modalHeading}>
              <h2 id="delete-subject-title">Видалити дисципліну?</h2>
              <button type="button" className={styles.closeButton} onClick={closeDelete} disabled={deleting} aria-label="Закрити">×</button>
            </div>
            <p className={styles.deleteDescription}>
              Ти справді хочеш видалити дисципліну <strong>«{subjectToDelete.name}»</strong>?
              Якщо до неї прив’язані завдання, видалення буде заблоковано.
            </p>
            {deleteError && <p className={styles.formError} role="alert">{deleteError}</p>}
            <div className={styles.formActions}>
              <button type="button" className={styles.secondaryButton} onClick={closeDelete} disabled={deleting}>Скасувати</button>
              <button type="button" className={styles.confirmDeleteButton} onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Видалення…' : 'Так, видалити'}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className={styles.modalBackdrop} onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}>
          <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="subject-modal-title">
            <div className={styles.modalHeading}>
              <h2 id="subject-modal-title">{editingId ? 'Редагувати дисципліну' : 'Нова дисципліна'}</h2>
              <button type="button" className={styles.closeButton} onClick={closeModal} disabled={saving} aria-label="Закрити">×</button>
            </div>
            <form onSubmit={handleSubmit} className={styles.form}>
              <label className={styles.field}>
                <span>Назва дисципліни *</span>
                <input name="name" value={form.name} onChange={updateField} maxLength={150} required autoFocus placeholder="Наприклад, Комп’ютерні системи" />
              </label>
              <label className={styles.field}>
                <span>Колір дисципліни</span>
                <div className={styles.colorInputRow}>
                  <input type="color" name="color" value={form.color} onChange={updateField} aria-label="Колір дисципліни" />
                  <span>{form.color.toUpperCase()}</span>
                </div>
              </label>
              <label className={styles.field}>
                <span>Кількість обов’язкових робіт (необов’язково)</span>
                <input type="number" name="requiredWorkCount" min="0" max="2147483647" step="1" value={form.requiredWorkCount} onChange={updateField} placeholder="Наприклад, 8" />
              </label>
              {formError && <p className={styles.formError} role="alert">{formError}</p>}
              <div className={styles.formActions}>
                <button type="button" className={styles.secondaryButton} onClick={closeModal} disabled={saving}>Скасувати</button>
                <button type="submit" className={styles.primaryButton} disabled={saving}>
                  {saving ? 'Збереження…' : editingId ? 'Зберегти зміни' : 'Створити дисципліну'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Subjects;
