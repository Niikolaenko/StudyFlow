import { useCallback, useEffect, useMemo, useState } from 'react';
import StatCard from '../../components/Dashboard/StatCard';
import UpcomingTasks from '../../components/Dashboard/UpcomingTasks';
import WeeklyActivity from '../../components/Dashboard/WeeklyActivity';
import Priorities from '../../components/Dashboard/Priorities';
import SubjectProgress from '../../components/Dashboard/SubjectProgress';
import { useAuth } from '../../context/AuthContext';
import styles from './Dashboard.module.css';

const API_URL = 'http://localhost:5000';
const isFinished = (task) => ['completed', 'submitted'].includes(task.status);

function Dashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const firstName = user?.fullName?.trim().split(/\s+/)[0];

  const loadDashboard = useCallback(async (signal) => {
    setLoading(true);
    setError('');

    try {
      const [tasksResponse, subjectsResponse] = await Promise.all([
        fetch(`${API_URL}/api/tasks`, { credentials: 'include', signal }),
        fetch(`${API_URL}/api/subjects`, { credentials: 'include', signal }),
      ]);

      const [tasksResult, subjectsResult] = await Promise.all([
        tasksResponse.json(),
        subjectsResponse.json(),
      ]);

      if (!tasksResponse.ok || tasksResult.success === false || !Array.isArray(tasksResult.data)) {
        throw new Error(tasksResult.message || 'Не вдалося завантажити завдання');
      }

      const subjectItems = Array.isArray(subjectsResult.data)
        ? subjectsResult.data
        : subjectsResult.data?.subjects;

      if (!subjectsResponse.ok || subjectsResult.success === false || !Array.isArray(subjectItems)) {
        throw new Error(subjectsResult.message || 'Не вдалося завантажити дисципліни');
      }

      if (!signal?.aborted) {
        setTasks(tasksResult.data);
        setSubjects(subjectItems);
      }
    } catch (err) {
      if (err.name !== 'AbortError' && !signal?.aborted) {
        setError(err.message || 'Помилка завантаження');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  const stats = useMemo(() => {
    const now = Date.now();
    const completed = tasks.filter(isFinished).length;
    const inProgress = tasks.filter((task) => task.status === 'in_progress').length;
    const overdue = tasks.filter((task) => !isFinished(task) &&
      (task.status === 'overdue' || (task.deadline && new Date(task.deadline).getTime() < now))).length;

    return [
      { id: 1, title: 'Загальний прогрес', value: `${tasks.length ? Math.round(completed / tasks.length * 100) : 0}%`, description: 'Від усіх завдань', icon: '↗', color: '#6956d9' },
      { id: 2, title: 'Виконано', value: String(completed), description: 'Виконано або здано', icon: '✓', color: '#22a879' },
      { id: 3, title: 'У процесі', value: String(inProgress), description: 'Завдань у роботі', icon: '◷', color: '#e6a23c' },
      { id: 4, title: 'Прострочено', value: String(overdue), description: 'Потребують уваги', icon: '!', color: '#e45d69' },
    ];
  }, [tasks]);

  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <h1>Доброго дня{firstName ? `, ${firstName}` : ''}! 👋</h1>
        <p>Ось огляд твоєї навчальної діяльності.</p>
      </div>
      {error && (
        <div className={styles.error} role="alert">
          {error} <button type="button" onClick={() => loadDashboard()}>Повторити</button>
        </div>
      )}
      {loading ? (
        <p className={styles.message} role="status">Завантаження статистики...</p>
      ) : !error && (
        <>
          <div className={styles.statistics}>
            {stats.map((item) => <StatCard key={item.id} {...item} />)}
          </div>
          <UpcomingTasks tasks={tasks} />
          <WeeklyActivity tasks={tasks} />
          <Priorities tasks={tasks} />
          <SubjectProgress tasks={tasks} subjects={subjects} />
        </>
      )}
    </div>
  );
}

export default Dashboard;
