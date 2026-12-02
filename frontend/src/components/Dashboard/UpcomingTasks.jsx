import styles from './UpcomingTasks.module.css';

const priorityLabels = { high: 'Високий', medium: 'Середній', low: 'Низький' };
const finished = (task) => ['completed', 'submitted'].includes(task.status);

function UpcomingTasks({ tasks = [] }) {
  const upcoming = tasks
    .filter((task) => !finished(task) && task.deadline && Number.isFinite(new Date(task.deadline).getTime()))
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 5);

  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2>Найближчі дедлайни</h2>
        <span>Показано: {upcoming.length}</span>
      </div>
      {upcoming.length === 0 ? (
        <p className={styles.empty}>Немає активних завдань із дедлайнами.</p>
      ) : (
        <div className={styles.taskList}>
          {upcoming.map((task) => {
            const overdue = new Date(task.deadline).getTime() < Date.now();
            return (
              <article key={task.id} className={styles.task}>
                <div className={styles.taskInfo}>
                  <h3>{task.title}</h3>
                  <p>{task.subject?.name || 'Без дисципліни'}</p>
                </div>
                <div className={styles.taskMeta}>
                  <span className={styles.deadline}>
                    {overdue ? 'Прострочено · ' : ''}
                    {new Intl.DateTimeFormat('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(task.deadline))}
                  </span>
                  <span className={`${styles.priority} ${styles[task.priority] || ''}`}>
                    {priorityLabels[task.priority] || 'Без пріоритету'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default UpcomingTasks;
