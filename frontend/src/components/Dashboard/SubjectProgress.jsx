import styles from './SubjectProgress.module.css';

const FINISHED_STATUSES = new Set(['completed', 'submitted']);
const DEFAULT_COLOR = '#6956d9';

function SubjectProgress({ tasks = [], subjects = [] }) {
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2>Прогрес за дисциплінами</h2>
        <span>Поточний семестр</span>
      </div>

      {subjects.length === 0 ? (
        <p className={styles.empty}>Дисциплін поки немає. Додай їх у розділі «Дисципліни».</p>
      ) : (
        <div className={styles.subjectList}>
          {subjects.map((subject) => {
            const subjectTasks = tasks.filter((task) => String(task.subjectId) === String(subject.id));
            const completed = subjectTasks.filter((task) => FINISHED_STATUSES.has(task.status)).length;
            const required = Number(subject.requiredWorkCount);
            const hasRequiredCount = subject.requiredWorkCount !== null &&
              subject.requiredWorkCount !== undefined &&
              Number.isInteger(required) && required >= 0;
            const total = hasRequiredCount ? Math.max(required, subjectTasks.length) : subjectTasks.length;
            const percentage = total > 0 ? Math.min(100, Math.round(completed / total * 100)) : 0;
            const color = /^#[0-9a-fA-F]{6}$/.test(subject.color || '') ? subject.color : DEFAULT_COLOR;

            return (
              <article key={subject.id} className={styles.subject}>
                <div className={styles.subjectInfo}>
                  <h3>{subject.name}</h3>
                  <span>{completed} із {total} робіт</span>
                </div>

                <div
                  className={styles.progressTrack}
                  role="progressbar"
                  aria-label={`Прогрес: ${subject.name}`}
                  aria-valuenow={percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={styles.progressBar}
                    style={{ width: `${percentage}%`, backgroundColor: color }}
                  />
                </div>

                <span className={styles.percentage}>{percentage}%</span>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default SubjectProgress;
