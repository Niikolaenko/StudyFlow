import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import styles from './WeeklyActivity.module.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { enabled: true } },
  scales: { y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0 } } },
};

function WeeklyActivity({ tasks = [] }) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return date;
  });
  const counts = days.map((day) => tasks.filter((task) => {
    if (!task.createdAt) return false;
    const created = new Date(task.createdAt);
    return !Number.isNaN(created.getTime()) && created.toDateString() === day.toDateString();
  }).length);
  const chartData = {
    labels: days.map((day) => new Intl.DateTimeFormat('uk-UA', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(day)),
    datasets: [{ label: 'Створено завдань', data: counts,
      backgroundColor: '#6956d9', borderRadius: 6, maxBarThickness: 38 }],
  };
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h2>Тижнева активність</h2>
        <span>Створено завдань · останні 7 днів</span>
      </div>
      <div className={styles.chart}>
        <Bar data={chartData} options={chartOptions} />
      </div>
    </section>
  );
}

export default WeeklyActivity;
