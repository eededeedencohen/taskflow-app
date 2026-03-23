import { useMemo } from 'react';
import { useTasks } from '../../hooks/useTasks';
import SummaryCards from './SummaryCards';
import StatusDonut from './StatusDonut';
import CompletionTimeline from './CompletionTimeline';
import GroupProgress from './GroupProgress';
import UrgentTasks from './UrgentTasks';
import RecentCompletions from './RecentCompletions';
import styles from './AnalyticsView.module.css';

export default function AnalyticsView() {
  const { tasks } = useTasks();

  const analytics = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed');
    const inProgress = tasks.filter((t) => t.status === 'In Progress');
    const pending = tasks.filter((t) => t.status === 'Pending');
    const stuck = tasks.filter((t) => t.status === 'Stuck');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdue = tasks.filter((t) => {
      if (!t.deadline || t.status === 'Completed') return false;
      const d = new Date(t.deadline);
      d.setHours(0, 0, 0, 0);
      return d < today;
    });

    const completionRate = total > 0 ? Math.round((completed.length / total) * 100) : 0;

    // Status distribution for donut
    const statusDistribution = [
      { name: 'ממתין', value: pending.length, color: '#6366f1' },
      { name: 'בביצוע', value: inProgress.length, color: '#f97316' },
      { name: 'הושלם', value: completed.length, color: '#22c55e' },
      { name: 'תקוע', value: stuck.length, color: '#ef4444' },
    ].filter((d) => d.value > 0);

    // Group progress
    const groups = {};
    tasks.forEach((t) => {
      const g = t.groupName || 'ללא קבוצה';
      if (!groups[g]) groups[g] = { total: 0, completed: 0 };
      groups[g].total++;
      if (t.status === 'Completed') groups[g].completed++;
    });
    const groupProgress = Object.entries(groups)
      .map(([name, data]) => ({
        name,
        completed: data.completed,
        total: data.total,
        percent: data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0,
      }))
      .sort((a, b) => b.percent - a.percent);

    // Completion timeline (last 30 days)
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const completionByDay = {};
    completed.forEach((t) => {
      const d = new Date(t.updatedAt);
      if (d >= thirtyDaysAgo) {
        const key = d.toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit' });
        completionByDay[key] = (completionByDay[key] || 0) + 1;
      }
    });
    const timelineData = [];
    let cumulative = 0;
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit' });
      cumulative += completionByDay[key] || 0;
      timelineData.push({ date: key, completed: completionByDay[key] || 0, cumulative });
    }

    // Urgent tasks
    const urgentTasks = tasks
      .filter((t) => t.status !== 'Completed' && t.deadline)
      .map((t) => {
        const dl = new Date(t.deadline);
        dl.setHours(0, 0, 0, 0);
        return { ...t, daysLeft: Math.ceil((dl - today) / 86400000) };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 8);

    // Recent completions
    const recentCompletions = [...completed]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 6);

    return {
      total,
      inProgress: inProgress.length,
      completed: completed.length,
      stuck: stuck.length,
      overdue: overdue.length,
      completionRate,
      statusDistribution,
      groupProgress,
      timelineData,
      urgentTasks,
      recentCompletions,
    };
  }, [tasks]);

  return (
    <div className={styles.container}>
      <div className={styles.grid}>
        <div className={styles.fullWidth}>
          <SummaryCards data={analytics} />
        </div>

        <div className={styles.oneThird}>
          <StatusDonut data={analytics.statusDistribution} />
        </div>
        <div className={styles.twoThirds}>
          <CompletionTimeline data={analytics.timelineData} />
        </div>

        <div className={styles.fullWidth}>
          <GroupProgress groups={analytics.groupProgress} />
        </div>

        <div className={styles.half}>
          <UrgentTasks tasks={analytics.urgentTasks} />
        </div>
        <div className={styles.half}>
          <RecentCompletions tasks={analytics.recentCompletions} />
        </div>
      </div>
    </div>
  );
}
