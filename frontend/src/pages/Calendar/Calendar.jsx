
import { useEffect, useMemo, useRef, useState } from 'react';
import './Calendar.css';

const API_URL = 'http://localhost:5000';

const WEEKDAYS = [
  'Пн',
  'Вт',
  'Ср',
  'Чт',
  'Пт',
  'Сб',
  'Нд',
];

const MONTH_FORMATTER = new Intl.DateTimeFormat('uk-UA', {
  month: 'long',
  year: 'numeric',
});

const LESSON_LABELS = {
  lecture: 'Лекція',
  laboratory: 'Лабораторна',
  practical: 'Практична',
  seminar: 'Семінар',
  other: 'Інше',
};

const ORIGINAL_TYPE_LABELS = {
  Лб: 'Лабораторна',
  Пз: 'Практична',
  КР: 'Контрольна робота',
  Зал: 'Залік',
  Ісп: 'Іспит',
  Екз: 'Іспит',
};

const SUGGESTED_NAMES = {
  КС: 'Комп’ютерні системи',
  ЕіБ: 'Економіка і бізнес',
  УпІТ: 'Управління IT-проєктами',
  ФВ: 'Фізичне виховання',
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const pad = (value) => String(value).padStart(2, '0');

const toDateKey = (date) => {
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-');
};

const parseDate = (value) => {
  if (!value) return null;

  const [year, month, day] = value
    .slice(0, 10)
    .split('-')
    .map(Number);

  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
};

const getMonthRange = (date) => {
  const firstDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    1
  );

  const lastDay = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  );

  return {
    dateFrom: toDateKey(firstDay),
    dateTo: toDateKey(lastDay),
  };
};

const getCalendarDays = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth();

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Monday = 0, Sunday = 6.
  const offset = (firstDay.getDay() + 6) % 7;

  const totalCells = Math.ceil(
    (offset + daysInMonth) / 7
  ) * 7;

  return Array.from({ length: totalCells }, (_, index) => {
    const dayNumber = index - offset + 1;

    if (dayNumber < 1 || dayNumber > daysInMonth) {
      return null;
    }

    return new Date(year, month, dayNumber);
  });
};

const formatTime = (value) => {
  return value ? String(value).slice(0, 5) : '';
};

const getLessonSubject = (lesson) => {
  return lesson.subject || lesson.Subject || null;
};

const getLessonLabel = (lesson) => {
  return (
    lesson.title ||
    getLessonSubject(lesson)?.name ||
    'Навчальне заняття'
  );
};

const getLessonType = (lesson) => {
  return LESSON_LABELS[lesson.lessonType] || 'Інше';
};

function Calendar() {
  const fileInputRef = useRef(null);

  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [selectedDate, setSelectedDate] = useState(
    () => toDateKey(new Date())
  );

  const [schedule, setSchedule] = useState([]);
  const [totalScheduleCount, setTotalScheduleCount] = useState(0);
  const [isScheduleLoading, setIsScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [importResult, setImportResult] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [preview, setPreview] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);

  const [subjects, setSubjects] = useState([]);
  const [subjectMappings, setSubjectMappings] = useState({});

  const [creatingFor, setCreatingFor] = useState(null);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] =
    useState('#6366F1');

  // Load saved lessons from the backend.
  const loadSchedule = async () => {
    setIsScheduleLoading(true);
    setScheduleError('');

    const { dateFrom, dateTo } = getMonthRange(currentMonth);

    try {
      const response = await fetch(
        `${API_URL}/api/schedule?dateFrom=${dateFrom}&dateTo=${dateTo}`,
        {
          credentials: 'include',
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Не вдалося завантажити розклад'
        );
      }

      if (!Array.isArray(result.data)) {
        throw new Error('Сервер повернув некоректний розклад');
      }

      setSchedule(result.data);

      // Fetch the total number of saved lessons, not only the displayed month.
      try {
        const countResponse = await fetch(
          `${API_URL}/api/schedule`,
          { credentials: 'include' }
        );
        const countResult = await countResponse.json();

        if (
          countResponse.ok &&
          countResult.success &&
          Array.isArray(countResult.data)
        ) {
          setTotalScheduleCount(countResult.data.length);
        }
      } catch {
        // Keep the calendar usable if the count request fails.
      }

      return true;
    } catch (err) {
      setScheduleError(
        err.message || 'Помилка завантаження розкладу'
      );
      return false;
    } finally {
      setIsScheduleLoading(false);
    }
  };

  // Reload lessons when the displayed month changes.
  useEffect(() => {
    loadSchedule();
  }, [currentMonth]);

  const getSubjectCodes = (lessons) => {
    return [
      ...new Set(lessons.map((lesson) => lesson.subjectName)),
    ].sort((a, b) => a.localeCompare(b, 'uk'));
  };

  const getSuggestedMapping = (code, availableSubjects) => {
    const suggestedName = SUGGESTED_NAMES[code];

    const match = availableSubjects.find((subject) => {
      return (
        subject.name.trim().toLocaleLowerCase('uk') ===
        (suggestedName || code).trim().toLocaleLowerCase('uk')
      );
    });

    return match?.id || '';
  };

  // Calendar navigation.
  const goToPreviousMonth = () => {
    const nextMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() - 1,
      1
    );

    setCurrentMonth(nextMonth);
    setSelectedDate(toDateKey(nextMonth));
  };

  const goToNextMonth = () => {
    const nextMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() + 1,
      1
    );

    setCurrentMonth(nextMonth);
    setSelectedDate(toDateKey(nextMonth));
  };

  const goToToday = () => {
    const today = new Date();

    setCurrentMonth(
      new Date(today.getFullYear(), today.getMonth(), 1)
    );

    setSelectedDate(toDateKey(today));
  };

  const handleDayClick = (date) => {
    setSelectedDate(toDateKey(date));
  };

  // Ask for confirmation before deleting a lesson or the entire schedule.
  const requestDeleteLesson = (lesson) => {
    setPendingDelete({
      type: 'lesson',
      id: lesson.id,
      title: getLessonLabel(lesson),
    });
  };

  const requestClearSchedule = () => {
    if (totalScheduleCount === 0) return;

    setPendingDelete({
      type: 'all',
      count: totalScheduleCount,
    });
  };

  const cancelDelete = () => {
    if (!isDeleting) setPendingDelete(null);
  };

  const confirmDelete = async () => {
    if (!pendingDelete || isDeleting) return;

    setIsDeleting(true);
    setError('');
    setSuccess('');

    const isClearAll = pendingDelete.type === 'all';
    const endpoint = isClearAll
      ? `${API_URL}/api/schedule/clear`
      : `${API_URL}/api/schedule/${encodeURIComponent(pendingDelete.id)}`;

    try {
      const response = await fetch(endpoint, {
        method: 'DELETE',
        credentials: 'include',
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Не вдалося видалити заняття');
      }

      setPendingDelete(null);

      if (isClearAll) {
        const deletedCount = result.data?.deletedCount ?? 0;
        setSchedule([]);
        setTotalScheduleCount(0);
        setSuccess(`Розклад очищено. Видалено занять: ${deletedCount}.`);
      } else {
        setSuccess('Заняття успішно видалено.');
        await loadSchedule();
      }
    } catch (err) {
      setError(err.message || 'Сталася помилка під час видалення');
    } finally {
      setIsDeleting(false);
    }
  };

  // Group lessons by calendar date.
  const lessonsByDate = useMemo(() => {
    const grouped = {};

    for (const lesson of schedule) {
      if (!lesson.lessonDate) continue;

      const date = String(lesson.lessonDate).slice(0, 10);

      if (!grouped[date]) {
        grouped[date] = [];
      }

      grouped[date].push(lesson);
    }

    return grouped;
  }, [schedule]);

  const calendarDays = useMemo(
    () => getCalendarDays(currentMonth),
    [currentMonth]
  );

  const selectedLessons = lessonsByDate[selectedDate] || [];

  const selectedDateObject = parseDate(selectedDate);

  const selectedDateLabel = selectedDateObject
    ? new Intl.DateTimeFormat('uk-UA', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(selectedDateObject)
    : '';

  // File import.
  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError('');
    setSuccess('');
    setImportResult(null);
    setPreview(null);
    setSelectedIds([]);
    setSubjects([]);
    setSubjectMappings({});
    setCreatingFor(null);

    if (!file.name.toLowerCase().endsWith('.xls')) {
      setError('Оберіть файл CIST у форматі .xls');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Розмір файлу не повинен перевищувати 5 МБ');
      event.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setIsLoading(true);

    try {
      const [previewResponse, subjectsResponse] =
        await Promise.all([
          fetch(`${API_URL}/api/schedule/import/preview`, {
            method: 'POST',
            credentials: 'include',
            body: formData,
          }),
          fetch(`${API_URL}/api/subjects`, {
            credentials: 'include',
          }),
        ]);

      const previewResult = await previewResponse.json();
      const subjectsResult = await subjectsResponse.json();

      if (!previewResponse.ok || !previewResult.success) {
        throw new Error(
          previewResult.message || 'Помилка обробки розкладу'
        );
      }

      if (!subjectsResponse.ok || !subjectsResult.success) {
        throw new Error(
          subjectsResult.message ||
            'Не вдалося завантажити дисципліни'
        );
      }

      if (
        !Array.isArray(previewResult.data?.lessons) ||
        !Array.isArray(subjectsResult.data)
      ) {
        throw new Error('Некоректна відповідь сервера');
      }

      const lessons = previewResult.data.lessons;
      const availableSubjects = subjectsResult.data;

      const mappings = {};

      for (const code of getSubjectCodes(lessons)) {
        mappings[code] = getSuggestedMapping(
          code,
          availableSubjects
        );
      }

      setSubjects(availableSubjects);
      setSubjectMappings(mappings);
      setPreview(previewResult.data);
      setSelectedIds(lessons.map((_, index) => index));
    } catch (err) {
      setError(
        err.message || 'Не вдалося завантажити розклад'
      );
    } finally {
      setIsLoading(false);
      event.target.value = '';
    }
  };

  const toggleLesson = (index) => {
    setSelectedIds((current) =>
      current.includes(index)
        ? current.filter((id) => id !== index)
        : [...current, index]
    );
  };

  const selectAll = () => {
    if (!preview) return;

    setSelectedIds(
      preview.lessons.map((_, index) => index)
    );
  };

  const deselectAll = () => {
    setSelectedIds([]);
  };

  const handleMappingChange = (code, subjectId) => {
    setSubjectMappings((current) => ({
      ...current,
      [code]: subjectId,
    }));
  };

  const startCreatingSubject = (code) => {
    setCreatingFor(code);
    setNewSubjectName(SUGGESTED_NAMES[code] || '');
    setNewSubjectColor('#6366F1');
    setError('');
    setSuccess('');
  };

  const cancelCreatingSubject = () => {
    setCreatingFor(null);
    setNewSubjectName('');
  };

  const createSubject = async (event) => {
    event.preventDefault();

    if (!creatingFor || isCreating) return;

    const name = newSubjectName.trim();

    if (!name) {
      setError('Введи назву дисципліни');
      return;
    }

    if (name.length > 150) {
      setError('Назва не може перевищувати 150 символів');
      return;
    }

    const existingSubject = subjects.find(
      (subject) =>
        subject.name.trim().toLocaleLowerCase('uk') ===
        name.toLocaleLowerCase('uk')
    );

    if (existingSubject) {
      handleMappingChange(creatingFor, existingSubject.id);
      setSuccess(
        `Використано наявну дисципліну «${existingSubject.name}»`
      );
      cancelCreatingSubject();
      return;
    }

    setIsCreating(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `${API_URL}/api/subjects`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name,
            color: newSubjectColor,
            requiredWorkCount: 0,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Не вдалося створити дисципліну'
        );
      }

      const subject = result.data;

      if (!subject?.id) {
        throw new Error(
          'Сервер не повернув ID створеної дисципліни'
        );
      }

      setSubjects((current) => [...current, subject]);

      handleMappingChange(creatingFor, subject.id);

      setSuccess(`Дисципліну «${name}» успішно створено`);

      cancelCreatingSubject();
    } catch (err) {
      setError(
        err.message || 'Помилка створення дисципліни'
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!preview || isSaving || isLoading || isCreating) return;

    setError('');
    setSuccess('');
    setImportResult(null);

    if (selectedIds.length === 0) {
      setError('Оберіть хоча б одне заняття для імпорту');
      return;
    }

    if (creatingFor) {
      setError('Спочатку заверши або скасуй створення дисципліни');
      return;
    }

    const allDates = preview.lessons
      .map((lesson) => lesson.lessonDate)
      .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))
      .sort();

    if (allDates.length !== preview.lessons.length) {
      setError('У файлі є заняття з некоректною датою');
      return;
    }

    const semesterStart = allDates[0];
    let semesterEnd = allDates[allDates.length - 1];

    if (semesterStart === semesterEnd) {
      const nextDay = new Date(`${semesterStart}T00:00:00Z`);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);
      semesterEnd = nextDay.toISOString().slice(0, 10);
    }

    const selectedSet = new Set(selectedIds);

    const lessons = preview.lessons
      .filter((_, index) => selectedSet.has(index))
      .map((lesson) => ({
        title: lesson.title,
        lessonDate: lesson.lessonDate,
        startTime: lesson.startTime,
        endTime: lesson.endTime,
        lessonType: lesson.lessonType,
        subjectId: subjectMappings[lesson.subjectName] || null,
        location: lesson.location || null,
        semesterStart,
        semesterEnd,
      }));

    setIsSaving(true);

    try {
      const response = await fetch(
        `${API_URL}/api/schedule/import/confirm`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessons }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Не вдалося зберегти розклад'
        );
      }

      if (
        !result.data ||
        !Number.isInteger(result.data.created) ||
        !Number.isInteger(result.data.skipped)
      ) {
        throw new Error(
          'Сервер повернув некоректний результат імпорту'
        );
      }

      setImportResult(result.data);

      setSuccess(
        `Імпорт завершено: додано ${result.data.created}, ` +
        `пропущено ${result.data.skipped} занять.`
      );

      // Refresh the displayed calendar after import.
      await loadSchedule();

      // Move to the month of the first selected lesson.
      const firstLesson = lessons
        .map((lesson) => lesson.lessonDate)
        .sort()[0];

      if (firstLesson) {
        const importedDate = parseDate(firstLesson);

        if (importedDate) {
          setCurrentMonth(
            new Date(
              importedDate.getFullYear(),
              importedDate.getMonth(),
              1
            )
          );

          setSelectedDate(firstLesson);
        }
      }
    } catch (err) {
      setError(err.message || 'Помилка збереження розкладу');
    } finally {
      setIsSaving(false);
    }
  };

  const subjectCodes = preview
    ? getSubjectCodes(preview.lessons)
    : [];

  const selectedSet = new Set(selectedIds);

  const selectedPreviewLessons = preview
    ? preview.lessons.filter((_, index) =>
        selectedSet.has(index)
      )
    : [];

  const selectedCodes = new Set(
    selectedPreviewLessons.map((lesson) => lesson.subjectName)
  );

  const mappedCount = subjectCodes.filter(
    (code) =>
      selectedCodes.has(code) && subjectMappings[code]
  ).length;

  const relevantCodes = subjectCodes.filter((code) =>
    selectedCodes.has(code)
  );

  return (
    <section className="calendar-page">
      {/* Page heading */}
      <div className="calendar-heading">
        <div>
          <h1>Календар</h1>
          <p>Плануй навчальні завдання та керуй розкладом.</p>
        </div>

        <button
          type="button"
          className="calendar-import-button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading || isCreating || isSaving}
        >
          {isLoading ? 'Завантаження...' : 'Імпортувати розклад'}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".xls"
        onChange={handleFileChange}
        disabled={isLoading || isCreating || isSaving}
        className="calendar-file-input"
        aria-label="Файл розкладу CIST"
      />

      {error && (
        <div className="calendar-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="calendar-success" role="status">
          {success}
        </div>
      )}

      {/* Monthly calendar */}
      <div className="calendar-month-card">
        <div className="calendar-month-toolbar">
          <div>
            <h2>Мій розклад</h2>
            <p>
              {schedule.length > 0
                ? `Занять у поточному місяці: ${schedule.length}`
                : 'Твої навчальні заняття за місяцями'}
            </p>
          </div>

          <div className="calendar-toolbar-actions">
            {totalScheduleCount > 0 && (
              <button
                type="button"
                className="calendar-clear-button"
                onClick={requestClearSchedule}
                disabled={isDeleting || isScheduleLoading}
              >
                <span aria-hidden="true">⌫</span>
                Очистити розклад
              </button>
            )}

            <div className="calendar-navigation">
            <button
              type="button"
              className="calendar-nav-button"
              onClick={goToPreviousMonth}
              aria-label="Попередній місяць"
            >
              ←
            </button>

            <button
              type="button"
              className="calendar-today-button"
              onClick={goToToday}
            >
              Сьогодні
            </button>

            <button
              type="button"
              className="calendar-nav-button"
              onClick={goToNextMonth}
              aria-label="Наступний місяць"
            >
              →
            </button>
            </div>
          </div>
        </div>

        <div className="calendar-month-title">
          {MONTH_FORMATTER.format(currentMonth)}
        </div>

        {scheduleError && (
          <div className="calendar-error" role="alert">
            {scheduleError}
            <button
              type="button"
              onClick={loadSchedule}
              className="calendar-retry-button"
            >
              Повторити
            </button>
          </div>
        )}

        <div className="calendar-grid">
          {WEEKDAYS.map((day) => (
            <div className="calendar-weekday" key={day}>
              {day}
            </div>
          ))}

          {calendarDays.map((date, index) => {
            if (!date) {
              return (
                <div
                  className="calendar-day calendar-day-empty"
                  key={`empty-${index}`}
                />
              );
            }

            const dateKey = toDateKey(date);
            const dayLessons = lessonsByDate[dateKey] || [];

            const isToday =
              dateKey === toDateKey(new Date());

            const isSelected = dateKey === selectedDate;

            return (
              <button
                type="button"
                key={dateKey}
                className={[
                  'calendar-day',
                  isToday ? 'calendar-day-today' : '',
                  isSelected ? 'calendar-day-selected' : '',
                  dayLessons.length ? 'calendar-day-has-lessons' : '',
                ].filter(Boolean).join(' ')}
                onClick={() => handleDayClick(date)}
                aria-label={`${dateKey}, занять: ${dayLessons.length}`}
                aria-pressed={isSelected}
              >
                <span className="calendar-day-number">
                  {date.getDate()}
                </span>

                <div className="calendar-day-events">
                  {dayLessons.slice(0, 2).map((lesson) => {
                    const subject = getLessonSubject(lesson);

                    return (
                      <span
                        className="calendar-event"
                        key={lesson.id}
                        style={{
                          '--event-color':
                            subject?.color || '#6366F1',
                        }}
                        title={`${getLessonLabel(lesson)} · ${formatTime(lesson.startTime)}`}
                      >
                        <span className="calendar-event-time">
                          {formatTime(lesson.startTime)}
                        </span>
                        <span className="calendar-event-title">
                          {subject?.name || lesson.title}
                        </span>
                      </span>
                    );
                  })}

                  {dayLessons.length > 2 && (
                    <span className="calendar-more-events">
                      +{dayLessons.length - 2} ще
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {isScheduleLoading && (
          <p className="calendar-loading">
            Завантаження занять...
          </p>
        )}

        {!isScheduleLoading && !scheduleError && schedule.length === 0 && (
          <div className="calendar-no-lessons">
            <p>У цьому місяці поки немає занять.</p>
            <span>
              Імпортуй розклад CIST або перейди до іншого місяця.
            </span>
          </div>
        )}

        {/* Selected day details */}
        <div className="calendar-day-details">
          <div className="calendar-day-details-heading">
            <div>
              <h3>{selectedDateLabel}</h3>
              <p>
                {selectedLessons.length === 0
                  ? 'На цей день занять не заплановано'
                  : `${selectedLessons.length} занять`}
              </p>
            </div>
          </div>

          {selectedLessons.length > 0 && (
            <div className="calendar-day-lesson-list">
              {selectedLessons.map((lesson) => {
                const subject = getLessonSubject(lesson);

                return (
                  <article
                    className="calendar-day-lesson"
                    key={lesson.id}
                    style={{
                      '--lesson-color':
                        subject?.color || '#6366F1',
                    }}
                  >
                    <div className="calendar-lesson-time">
                      <strong>{formatTime(lesson.startTime)}</strong>
                      <span>{formatTime(lesson.endTime)}</span>
                    </div>

                    <div className="calendar-lesson-info">
                      <h4>
                        {subject?.name || lesson.title}
                      </h4>
                      <p>{getLessonLabel(lesson)}</p>
                      <span className="calendar-lesson-type">
                        {getLessonType(lesson)}
                      </span>

                      {lesson.teacher && (
                        <span className="calendar-lesson-meta">
                          Викладач: {lesson.teacher}
                        </span>
                      )}

                      {lesson.location && (
                        <span className="calendar-lesson-meta">
                          Місце: {lesson.location}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      className="calendar-delete-button"
                      onClick={() => requestDeleteLesson(lesson)}
                      disabled={isDeleting}
                      aria-label={`Видалити заняття: ${getLessonLabel(lesson)}`}
                      title="Видалити заняття"
                    >
                      <span aria-hidden="true">🗑</span>
                      <span>Видалити</span>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Import empty state */}
      {!preview && !isLoading && (
        <div className="calendar-empty">
          <h2>Імпорт навчального розкладу</h2>
          <p>
            Імпортуй розклад CIST ХНУРЕ, щоб автоматично
            додати лабораторні, практичні та інші заняття
            до календаря.
          </p>
          <p>
            Навчальні завдання, курсові роботи та власні
            дедлайни створюються і редагуються окремо.
          </p>
        </div>
      )}

      {/* Import preview */}
      {preview && (
        <>
          <div className="calendar-preview">
            <div className="calendar-preview-heading">
              <div>
                <h2>Попередній перегляд розкладу</h2>
                <p>Файл: {preview.filename}</p>
              </div>

              <div className="calendar-preview-count">
                Обрано: {selectedIds.length} із {preview.total}
              </div>
            </div>

            <div className="calendar-preview-actions">
              <button
                type="button"
                onClick={selectAll}
                disabled={isSaving}
              >
                Обрати всі
              </button>

              <button
                type="button"
                onClick={deselectAll}
                disabled={isSaving}
              >
                Зняти вибір
              </button>
            </div>

            <div className="calendar-table-wrapper">
              <table className="calendar-table">
                <thead>
                  <tr>
                    <th>Вибір</th>
                    <th>Дата</th>
                    <th>Час</th>
                    <th>Дисципліна</th>
                    <th>Тип</th>
                  </tr>
                </thead>

                <tbody>
                  {preview.lessons.map((lesson, index) => (
                    <tr
                      key={[
                        lesson.lessonDate,
                        lesson.startTime,
                        lesson.subjectName,
                        index,
                      ].join('-')}
                    >
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedSet.has(index)}
                          onChange={() => toggleLesson(index)}
                          disabled={isSaving}
                          aria-label={
                            `Обрати заняття ${lesson.subjectName} ` +
                            `${lesson.lessonDate}`
                          }
                        />
                      </td>

                      <td>{lesson.lessonDate}</td>

                      <td>
                        {lesson.startTime}–{lesson.endTime}
                      </td>

                      <td>{lesson.subjectName}</td>

                      <td>
                        {ORIGINAL_TYPE_LABELS[lesson.originalType] ||
                          LESSON_LABELS[lesson.lessonType] ||
                          'Інше'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="calendar-preview-note">
              Це попередній перегляд. Заняття ще не збережені
              в базі даних.
            </p>
          </div>

          <div className="calendar-preview calendar-mapping">
            <div className="calendar-preview-heading">
              <div>
                <h2>Зіставлення дисциплін</h2>
                <p>
                  Вибери відповідну дисципліну StudyFlow
                  для кожного скорочення CIST.
                </p>
              </div>

              <div className="calendar-preview-count">
                Зіставлено: {mappedCount} із {relevantCodes.length}
              </div>
            </div>

            {subjectCodes.map((code) => {
              const lessonCount = selectedPreviewLessons.filter(
                (lesson) => lesson.subjectName === code
              ).length;

              if (lessonCount === 0) return null;

              return (
                <div className="calendar-mapping-row" key={code}>
                  <div className="calendar-mapping-info">
                    <strong>{code}</strong>
                    <span>{lessonCount} занять у виборі</span>
                  </div>

                  <div className="calendar-mapping-controls">
                    <select
                      value={subjectMappings[code] || ''}
                      disabled={isSaving}
                      onChange={(event) =>
                        handleMappingChange(code, event.target.value)
                      }
                      aria-label={`Дисципліна StudyFlow для ${code}`}
                    >
                      <option value="">Без прив'язки</option>

                      {subjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="calendar-secondary-button"
                      disabled={isSaving}
                      onClick={() => startCreatingSubject(code)}
                    >
                      + Створити
                    </button>
                  </div>
                </div>
              );
            })}

            {creatingFor && (
              <form
                className="calendar-create-form"
                onSubmit={createSubject}
              >
                <h3>
                  Нова дисципліна для «{creatingFor}»
                </h3>

                <label htmlFor="new-subject-name">
                  Назва дисципліни
                </label>

                <input
                  id="new-subject-name"
                  type="text"
                  value={newSubjectName}
                  onChange={(event) =>
                    setNewSubjectName(event.target.value)
                  }
                  maxLength={150}
                  required
                  disabled={isCreating}
                  placeholder="Повна назва дисципліни"
                />

                <label htmlFor="new-subject-color">
                  Колір дисципліни
                </label>

                <input
                  id="new-subject-color"
                  type="color"
                  value={newSubjectColor}
                  onChange={(event) =>
                    setNewSubjectColor(event.target.value)
                  }
                  disabled={isCreating}
                />

                <div className="calendar-form-actions">
                  <button
                    type="submit"
                    className="calendar-import-button"
                    disabled={isCreating}
                  >
                    {isCreating
                      ? 'Створення...'
                      : 'Створити дисципліну'}
                  </button>

                  <button
                    type="button"
                    className="calendar-secondary-button"
                    onClick={cancelCreatingSubject}
                    disabled={isCreating}
                  >
                    Скасувати
                  </button>
                </div>
              </form>
            )}

            <p className="calendar-preview-note">
              Зіставлення застосовується до всіх обраних
              занять із відповідним скороченням.
              Незіставлені дисципліни можна залишити без прив'язки.
            </p>

            <p className="calendar-preview-note">
              Під час імпорту зберігаються лише заняття.
              Завдання та дедлайни автоматично не створюються.
            </p>

            <div className="calendar-preview-actions">
              <button
                type="button"
                className="calendar-import-button"
                onClick={handleConfirmImport}
                disabled={
                  isSaving ||
                  isLoading ||
                  isCreating ||
                  selectedIds.length === 0
                }
              >
                {isSaving
                  ? 'Збереження...'
                  : `Зберегти вибрані заняття (${selectedIds.length})`}
              </button>
            </div>

            {importResult && (
              <p className="calendar-preview-note" role="status">
                Додано: {importResult.created}. Пропущено:{' '}
                {importResult.skipped}.
              </p>
            )}
          </div>
        </>
      )}

      {pendingDelete && (
        <div
          className="calendar-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) cancelDelete();
          }}
        >
          <section
            className="calendar-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-confirm-title"
            aria-describedby="calendar-confirm-description"
          >
            <div className="calendar-confirm-icon" aria-hidden="true">
              {pendingDelete.type === 'all' ? '!' : '🗑'}
            </div>

            <h2 id="calendar-confirm-title">
              {pendingDelete.type === 'all'
                ? 'Очистити весь розклад?'
                : 'Видалити заняття?'}
            </h2>

            <p id="calendar-confirm-description">
              {pendingDelete.type === 'all'
                ? `Буде безповоротно видалено всі ${pendingDelete.count} занять. Дисципліни та навчальні завдання залишаться.`
                : `Заняття «${pendingDelete.title}» буде безповоротно видалено з розкладу.`}
            </p>

            <div className="calendar-confirm-actions">
              <button
                type="button"
                className="calendar-secondary-button"
                onClick={cancelDelete}
                disabled={isDeleting}
              >
                Скасувати
              </button>

              <button
                type="button"
                className="calendar-confirm-delete-button"
                onClick={confirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'Видалення...' : 'Так, видалити'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

export default Calendar;
