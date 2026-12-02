import styles from './StatCard.module.css';

function StatCard({ title, value, description, icon, color }) {
  return (
    <article className={styles.card}>
      <div className={styles.top}>
        <span className={styles.title}>{title}</span>

        <span
          className={styles.icon}
          style={{ '--card-color': color }}
        >
          {icon}
        </span>
      </div>

      <div className={styles.value}>{value}</div>

      <p className={styles.description}>
        {description}
      </p>
    </article>
  );
}

export default StatCard;
