
import { useCallback, useEffect, useMemo, useState } from 'react';
import styles from './Tasks.module.css';

const API_URL = 'http://localhost:5000';

const TASK_TYPES = {
  laboratory: 'Лабораторна робота',
  practical: 'Практична робота',
  coursework: 'Курсова робота',
  test: 'Контрольна робота',
  credit: 'Залік',
  other: 'Інше',
};

const PRIORITIES = {
  high: 'Високий',
  medium: 'Середній',
  low: 'Низький',
};

const STATUSES = {
  planned: 'Заплановано',
  in_progress: 'У процесі',
  completed: 'Виконано',
  submitted: 'Здано',
  overdue: 'Прострочено',
};

const INITIAL_FORM = {
  title: '',
  subjectId: '',
  taskType: 'laboratory',
  description: '',
  deadline: '',
  priority: 'medium',
  status: 'planned',
  materialsUrl: '',
};

function formatDeadline(value) {
  if (!value) return 'Без дедлайну';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Некоректна дата';
  }

  return new Intl.DateTimeFormat('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function toDateTimeLocal(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  const pad = (number) => String(number).padStart(2, '0');

  return [
    date.getFullYear(),
    '-',
    pad(date.getMonth() + 1),
    '-',
    pad(date.getDate()),
    'T',
    pad(date.getHours()),
    ':',
    pad(date.getMinutes()),
  ].join('');
}

function getFormFromTask(task) {
  return {
    title: task.title || '',
    subjectId: task.subjectId || task.subject?.id || '',
    taskType: task.taskType || 'laboratory',
    description: task.description || '',
    deadline: toDateTimeLocal(task.deadline),
    priority: task.priority || 'medium',
    status: task.status || 'planned',
    materialsUrl: task.materialsUrl || '',
  };
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    ...options,
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || 'Помилка виконання запиту'
    );
  }

  return result.data;
}

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('deadline');

  const filterSubjects = useMemo(() => {
    const unique = new Map();
    tasks.forEach((task) => {
      if (task.subject?.id) {
        unique.set(task.subject.id, task.subject.name);
      }
    });
    return [...unique.entries()].sort((a, b) => a[1].localeCompare(b[1], 'uk'));
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('uk');
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    const dateValue = (value) => {
      const timestamp = value ? new Date(value).getTime() : NaN;
      return Number.isFinite(timestamp) ? timestamp : Infinity;
    };

    return tasks.filter((task) => {
      const matchesSearch = !query || (task.title || '').toLocaleLowerCase('uk').includes(query);
      const matchesSubject = subjectFilter === 'all' ||
        (subjectFilter === 'none' ? !task.subjectId && !task.subject?.id :
          (task.subjectId || task.subject?.id) === subjectFilter);
      return matchesSearch && matchesSubject &&
        (statusFilter === 'all' || task.status === statusFilter) &&
        (priorityFilter === 'all' || task.priority === priorityFilter);
    }).sort((a, b) => {
      if (sortBy === 'priority') {
        return (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3) ||
          dateValue(a.deadline) - dateValue(b.deadline);
      }
      if (sortBy === 'newest') {
        return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
      }
      return dateValue(a.deadline) - dateValue(b.deadline);
    });
  }, [tasks, search, subjectFilter, statusFilter, priorityFilter, sortBy]);

  const hasActiveFilters = Boolean(search.trim()) || subjectFilter !== 'all' ||
    statusFilter !== 'all' || priorityFilter !== 'all' || sortBy !== 'deadline';

  const resetFilters = () => {
    setSearch('');
    setSubjectFilter('all');
    setStatusFilter('all');
    setPriorityFilter('all');
    setSortBy('deadline');
  };

  const isEditing = editingTaskId !== null;

  const loadTasks = useCallback(async (signal) => {
    setLoading(true);
    setError('');

    try {
      const data = await apiRequest('/api/tasks', {
        signal,
      });

      if (!Array.isArray(data)) {
        throw new Error('Некоректний формат списку завдань');
      }

      if (!signal?.aborted) {
        setTasks(data);
      }
    } catch (err) {
      if (err.name !== 'AbortError' && !signal?.aborted) {
        setError(err.message);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadTasks(controller.signal);

    return () => controller.abort();
  }, [loadTasks]);

  const closeModal = useCallback(() => {
    if (saving) return;

    setIsModalOpen(false);
    setEditingTaskId(null);
    setFormError('');
  }, [saving]);

  useEffect(() => {
    if (!isModalOpen) return undefined;

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        closeModal();
      }
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isModalOpen, closeModal]);

  const loadSubjects = async () => {
    setSubjectsLoading(true);

    try {
      const data = await apiRequest('/api/subjects');

      if (!Array.isArray(data)) {
        throw new Error('Некоректний список дисциплін');
      }

      setSubjects(data);
    } catch (err) {
      setFormError(
        `Не вдалося завантажити дисципліни: ${err.message}`
      );
    } finally {
      setSubjectsLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingTaskId(null);
    setForm({ ...INITIAL_FORM });
    setFormError('');
    setSuccess('');
    setSubjects([]);
    setIsModalOpen(true);

    loadSubjects();
  };

  const openEditModal = (task) => {
    setEditingTaskId(task.id);
    setForm(getFormFromTask(task));
    setFormError('');
    setSuccess('');
    setSubjects([]);
    setIsModalOpen(true);

    loadSubjects();
  };

  const openDeleteModal = (task) => {
    setTaskToDelete(task);
    setDeleteError('');
    setSuccess('');
  };

  const closeDeleteModal = useCallback(() => {
    if (deleting) return;
    setTaskToDelete(null);
    setDeleteError('');
  }, [deleting]);

  useEffect(() => {
    if (!taskToDelete) return undefined;

    const handleEscape = (event) => {
      if (event.key === 'Escape') closeDeleteModal();
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [taskToDelete, closeDeleteModal]);

  const handleDelete = async () => {
    if (!taskToDelete || deleting) return;

    setDeleting(true);
    setDeleteError('');

    try {
      await apiRequest(`/api/tasks/${taskToDelete.id}`, {
        method: 'DELETE',
      });

      setTaskToDelete(null);
      setSuccess('Завдання успішно видалено!');
      await loadTasks();
    } catch (err) {
      setDeleteError(err.message || 'Не вдалося видалити завдання');
    } finally {
      setDeleting(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const title = form.title.trim();

    if (!title) {
      setFormError('Вкажи назву завдання');
      return;
    }

    if (title.length > 200) {
      setFormError('Назва не може перевищувати 200 символів');
      return;
    }

    const payload = {
      title,
      taskType: form.taskType,
      priority: form.priority,
      status: isEditing ? form.status : 'planned',
      subjectId: form.subjectId || null,
      description: form.description.trim() || null,
      deadline: null,
      materialsUrl: form.materialsUrl.trim() || null,
    };

    if (form.deadline) {
      const deadlineDate = new Date(form.deadline);

      if (Number.isNaN(deadlineDate.getTime())) {
        setFormError('Вкажи коректну дату дедлайну');
        return;
      }

      payload.deadline = deadlineDate.toISOString();
    }

    setSaving(true);
    setFormError('');

    const taskId = editingTaskId;

    try {
      if (isEditing) {
        await apiRequest(`/api/tasks/${taskId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/tasks', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
      }

      setIsModalOpen(false);
      setEditingTaskId(null);
      setForm({ ...INITIAL_FORM });

      setSuccess(
        taskId
          ? 'Завдання успішно оновлено!'
          : 'Завдання успішно створено!'
      );

      await loadTasks();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <div>
          <h1>Мої завдання</h1>
          <p>
            Керуй навчальними завданнями та відстежуй дедлайни.
          </p>
        </div>

        <div className={styles.headingActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => loadTasks()}
            disabled={loading}
          >
            Оновити
          </button>

          <button
            type="button"
            className={styles.primaryButton}
            onClick={openCreateModal}
          >
            + Нове завдання
          </button>
        </div>
      </header>

      {success && (
        <div className={styles.success} role="status">
          {success}
        </div>
      )}

      {error && (
        <div className={styles.error} role="alert">
          {error}

          <button
            type="button"
            className={styles.retryButton}
            onClick={() => loadTasks()}
          >
            Повторити
          </button>
        </div>
      )}

      {loading && (
        <div className={styles.message} role="status">
          Завантаження завдань...
        </div>
      )}

      {!loading && !error && tasks.length === 0 && (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>✓</div>

          <h2>Завдань поки немає</h2>

          <p>
            Створи перше завдання, щоб почати планувати
            навчання та контролювати дедлайни.
          </p>

          <button
            type="button"
            className={styles.primaryButton}
            onClick={openCreateModal}
          >
            + Створити завдання
          </button>
        </div>
      )}

      {!loading && !error && tasks.length > 0 && (
        <div className={styles.content}>
          <div className={styles.filters} aria-label="Пошук і фільтри завдань">
            <div className={styles.filterField}>
              <label htmlFor="tasks-search">Пошук за назвою</label>
              <input id="tasks-search" type="search" value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Назва завдання..." />
            </div>
            <div className={styles.filterField}>
              <label htmlFor="tasks-subject">Дисципліна</label>
              <select id="tasks-subject" value={subjectFilter}
                onChange={(event) => setSubjectFilter(event.target.value)}>
                <option value="all">Усі дисципліни</option>
                <option value="none">Без дисципліни</option>
                {filterSubjects.map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
            </div>
            <div className={styles.filterField}>
              <label htmlFor="tasks-status">Статус</label>
              <select id="tasks-status" value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="all">Усі статуси</option>
                {Object.entries(STATUSES).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div className={styles.filterField}>
              <label htmlFor="tasks-priority">Пріоритет</label>
              <select id="tasks-priority" value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}>
                <option value="all">Усі пріоритети</option>
                {Object.entries(PRIORITIES).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div className={styles.filterField}>
              <label htmlFor="tasks-sort">Сортування</label>
              <select id="tasks-sort" value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}>
                <option value="deadline">Найближчий дедлайн</option>
                <option value="newest">Спочатку нові</option>
                <option value="priority">За пріоритетом</option>
              </select>
            </div>
            <button type="button" className={styles.secondaryButton}
              onClick={resetFilters} disabled={!hasActiveFilters}>
              Скинути
            </button>
          </div>
          <div className={styles.listHeading}>
            <h2>Список завдань</h2>
            <span>Показано: {visibleTasks.length} із {tasks.length}</span>
          </div>

          {visibleTasks.length === 0 && (
            <div className={styles.noResults} role="status">
              За обраними умовами завдань не знайдено.
              <button type="button" className={styles.secondaryButton}
                onClick={resetFilters}>Скинути фільтри</button>
            </div>
          )}
          <div className={styles.list}>
            {visibleTasks.map((task) => (
              <article
                className={styles.taskCard}
                key={task.id}
              >
                <div className={styles.taskMain}>
                  <div className={styles.taskTitleRow}>
                    {task.subject?.color && (
                      <span
                        className={styles.subjectDot}
                        style={{
                          backgroundColor: task.subject.color,
                        }}
                      />
                    )}

                    <h3>{task.title}</h3>
                  </div>

                  <p className={styles.taskSubject}>
                    {task.subject?.name || 'Без дисципліни'}
                    {' · '}
                    {TASK_TYPES[task.taskType] || 'Інше'}
                  </p>

                  {task.description && (
                    <p className={styles.description}>
                      {task.description}
                    </p>
                  )}

                  <div className={styles.badges}>
                    <span
                      className={`${styles.badge} ${
                        styles[`status_${task.status}`] || ''
                      }`}
                    >
                      {STATUSES[task.status] || task.status}
                    </span>

                    <span
                      className={`${styles.badge} ${
                        styles[`priority_${task.priority}`] || ''
                      }`}
                    >
                      {PRIORITIES[task.priority] || 'Середній'}
                      {' пріоритет'}
                    </span>
                  </div>
                </div>

                <div className={styles.taskSide}>
                  <span className={styles.deadlineLabel}>
                    Дедлайн
                  </span>

                  <strong>
                    {formatDeadline(task.deadline)}
                  </strong>

                  {task.materialsUrl && (
                    <a
                      href={task.materialsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Матеріали
                    </a>
                  )}

                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => openEditModal(task)}
                    aria-label={`Редагувати: ${task.title}`}
                  >
                    Редагувати
                  </button>

                  <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={() => openDeleteModal(task)}
                    aria-label={`Видалити: ${task.title}`}
                  >
                    Видалити
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {taskToDelete && (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDeleteModal();
            }
          }}
        >
          <div
            className={styles.deleteModal}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-task-title"
            aria-describedby="delete-task-description"
          >
            <div className={styles.deleteIcon} aria-hidden="true">!</div>
            <h2 id="delete-task-title">Видалити завдання?</h2>
            <p id="delete-task-description">
              Ти збираєшся видалити завдання
              {' '}<strong>{taskToDelete.title}</strong>.
              Цю дію неможливо скасувати.
            </p>

            {deleteError && (
              <div className={styles.error} role="alert">
                {deleteError}
              </div>
            )}

            <div className={styles.deleteActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={closeDeleteModal}
                disabled={deleting}
                autoFocus
              >
                Скасувати
              </button>
              <button
                type="button"
                className={styles.confirmDeleteButton}
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Видалення...' : 'Так, видалити'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-modal-title"
          >
            <div className={styles.modalHeading}>
              <div>
                <h2 id="task-modal-title">
                  {isEditing
                    ? 'Редагування завдання'
                    : 'Нове завдання'}
                </h2>

                <p>
                  {isEditing
                    ? 'Зміни інформацію про навчальну роботу.'
                    : 'Заповни інформацію про навчальну роботу.'}
                </p>
              </div>

              <button
                type="button"
                className={styles.closeButton}
                onClick={closeModal}
                disabled={saving}
                aria-label="Закрити форму"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className={styles.form}
            >
              <div className={styles.field}>
                <label htmlFor="task-title">
                  Назва завдання *
                </label>

                <input
                  id="task-title"
                  name="title"
                  type="text"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Наприклад: Лабораторна робота №3"
                  maxLength={200}
                  required
                  autoFocus
                />
              </div>

              <div className={styles.formGrid}>
                <div className={styles.field}>
                  <label htmlFor="task-subject">
                    Дисципліна
                  </label>

                  <select
                    id="task-subject"
                    name="subjectId"
                    value={form.subjectId}
                    onChange={handleChange}
                    disabled={subjectsLoading}
                  >
                    <option value="">
                      {subjectsLoading
                        ? 'Завантаження...'
                        : 'Без дисципліни'}
                    </option>

                    {subjects.map((subject) => (
                      <option
                        key={subject.id}
                        value={subject.id}
                      >
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label htmlFor="task-type">
                    Тип роботи
                  </label>

                  <select
                    id="task-type"
                    name="taskType"
                    value={form.taskType}
                    onChange={handleChange}
                  >
                    {Object.entries(TASK_TYPES).map(
                      ([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="task-description">
                  Опис
                </label>

                <textarea
                  id="task-description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Що потрібно виконати?"
                  rows={3}
                />
              </div>

              <div className={styles.formGrid}>
                <div className={styles.field}>
                  <label htmlFor="task-deadline">
                    Дедлайн
                  </label>

                  <input
                    id="task-deadline"
                    name="deadline"
                    type="datetime-local"
                    value={form.deadline}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="task-priority">
                    Пріоритет
                  </label>

                  <select
                    id="task-priority"
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                  >
                    {Object.entries(PRIORITIES).map(
                      ([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              {isEditing && (
                <div className={styles.field}>
                  <label htmlFor="task-status">
                    Статус завдання
                  </label>

                  <select
                    id="task-status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {Object.entries(STATUSES).map(
                      ([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}

              <div className={styles.field}>
                <label htmlFor="task-materials">
                  Посилання на матеріали
                </label>

                <input
                  id="task-materials"
                  name="materialsUrl"
                  type="url"
                  value={form.materialsUrl}
                  onChange={handleChange}
                  placeholder="https://..."
                  maxLength={2048}
                />
              </div>

              {formError && (
                <div className={styles.error} role="alert">
                  {formError}
                </div>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={closeModal}
                  disabled={saving}
                >
                  Скасувати
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={saving}
                >
                  {saving
                    ? 'Збереження...'
                    : isEditing
                      ? 'Зберегти зміни'
                      : 'Створити завдання'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Tasks;
