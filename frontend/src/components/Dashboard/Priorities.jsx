import styles from './Priorities.module.css';

function Priorities({ tasks = [] }) {
  const active = tasks.filter((task) => !['completed', 'submitted'].includes(task.status));
  const groups = [
    { id: 'high', title: 'Високий', description: 'Першочергові завдання', color: 'red' },
    { id: 'medium', title: 'Середній', description: 'Звичайний пріоритет', color: 'orange' },
    { id: 'low', title: 'Низький', description: 'Можуть зачекати', color: 'green' },
  ];
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2>Пріоритети завдань</h2>
        <span>Активні завдання</span>
      </div>
      <div className={styles.grid}>
        {groups.map((item) => (
          <article key={item.id} className={`${styles.card} ${styles[item.color]}`}>
            <div className={styles.cardTop}>
              <h3>{item.title}</h3>
              <span className={styles.count}>{active.filter((task) => task.priority === item.id).length}</span>
            </div>
            <p>{item.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default Priorities;
