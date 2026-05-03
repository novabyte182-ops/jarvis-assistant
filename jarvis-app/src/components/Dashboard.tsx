import { useState, useEffect, useCallback } from 'react';
import { apiCall, formatTime, formatCountdown } from '../lib/api';
import type { TaskStats, Task, NextPrayer } from '../lib/types';

interface Props {
  settings: { city: string; country: string; method: number };
  onSwitchTab: (tab: string) => void;
}

export default function Dashboard({ settings, onSwitchTab }: Props) {
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [todayTasks, setTodayTasks] = useState<Task[]>([]);
  const [nextPrayer, setNextPrayer] = useState<NextPrayer | null>(null);
  const [prayersCompleted, setPrayersCompleted] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const [greeting, setGreeting] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [statsData, todayData, prayerData, logData] = await Promise.all([
        apiCall('/tasks/stats'),
        apiCall('/tasks/today'),
        apiCall(`/prayers?city=${encodeURIComponent(settings.city)}&country=${encodeURIComponent(settings.country)}&method=${settings.method}`),
        apiCall('/prayers/log'),
      ]);

      setStats(statsData.stats);
      setTodayTasks(todayData.tasks || []);
      setNextPrayer(prayerData.next_prayer);
      setCountdown(prayerData.next_prayer.remaining_seconds);

      const log = logData.log || [];
      const completed = log.filter((l: { completed: boolean; prayer_name: string }) => l.completed && l.prayer_name !== 'Sunrise').length;
      setPrayersCompleted(completed);
    } catch (err) {
      console.error('Dashboard load error:', err);
    }
  }, [settings]);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) setGreeting('Good Morning');
    else if (hour >= 12 && hour < 17) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const pendingCount = stats ? stats.pending + stats.in_progress : 0;

  return (
    <section className="tab-panel active">
      <header className="tab-header">
        <h1>{greeting}, Scholar</h1>
        <p className="date-display">{dateStr}</p>
      </header>

      <div className="dashboard-grid">
        <div className="dash-card" onClick={() => onSwitchTab('prayers')}>
          <div className="card-icon">🕌</div>
          <div className="card-body">
            <p className="card-label">Next Prayer</p>
            <h3 className="card-value">{nextPrayer?.name || 'Loading...'}</h3>
            <p className="card-sub countdown">{formatCountdown(countdown)}</p>
          </div>
        </div>

        <div className="dash-card" onClick={() => onSwitchTab('tasks')}>
          <div className="card-icon">📋</div>
          <div className="card-body">
            <p className="card-label">Pending Tasks</p>
            <h3 className="card-value">{pendingCount}</h3>
            <p className="card-sub" style={{ color: stats?.overdue ? 'var(--danger)' : 'var(--text-secondary)' }}>
              {stats?.overdue ? `${stats.overdue} overdue!` : 'All caught up'}
            </p>
          </div>
        </div>

        <div className="dash-card" onClick={() => onSwitchTab('schedule')}>
          <div className="card-icon">📅</div>
          <div className="card-body">
            <p className="card-label">Today's Events</p>
            <h3 className="card-value">{stats?.today || 0}</h3>
            <p className="card-sub">View timeline</p>
          </div>
        </div>

        <div className="dash-card" onClick={() => onSwitchTab('prayers')}>
          <div className="card-icon">🤲</div>
          <div className="card-body">
            <p className="card-label">Prayers Today</p>
            <h3 className="card-value">{prayersCompleted}/5</h3>
            <div className="progress-bar-sm">
              <div className="progress-fill" style={{ width: `${(prayersCompleted / 5) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="quick-actions">
        <h2 className="section-title">Quick Actions</h2>
        <div className="action-chips">
          <button className="chip" onClick={() => onSwitchTab('chat')}>💬 Ask JARVIS</button>
          <button className="chip" onClick={() => onSwitchTab('tasks')}>➕ Add Task</button>
          <button className="chip" onClick={() => onSwitchTab('prayers')}>🕌 Prayer Times</button>
          <button className="chip" onClick={() => onSwitchTab('schedule')}>📅 Today's Schedule</button>
        </div>
      </div>

      <div className="section-block">
        <h2 className="section-title">Today's Tasks</h2>
        {todayTasks.length === 0 ? (
          <p className="empty-state-small">No tasks due today. Enjoy your day!</p>
        ) : (
          todayTasks.slice(0, 3).map((task) => (
            <div key={task.id} className={`task-item priority-${task.priority} ${task.status === 'completed' ? 'completed' : ''}`}>
              <div className="task-content">
                <div className="task-title">{task.title}</div>
                <div className="task-meta">
                  <span>{task.due_time ? formatTime(task.due_time) : 'Today'}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
