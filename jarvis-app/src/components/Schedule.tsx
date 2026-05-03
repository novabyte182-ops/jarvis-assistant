import { useState, useEffect, useCallback } from 'react';
import { apiCall, formatTime } from '../lib/api';
import type { ScheduleItem } from '../lib/types';

interface Props {
  settings: { city: string; country: string; method: number };
}

export default function Schedule({ settings }: Props) {
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);

  const loadSchedule = useCallback(async () => {
    try {
      const data = await apiCall(`/schedule/today?city=${encodeURIComponent(settings.city)}&country=${encodeURIComponent(settings.country)}`);
      setSchedule(data.schedule || []);
    } catch (err) {
      console.error('Schedule load error:', err);
    }
  }, [settings]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const iconMap: Record<string, string> = {
    prayer: '\uD83D\uDD4C',
    academic: '\uD83D\uDCDA',
    personal: '\uD83D\uDC64',
    suggestion: '\uD83D\uDCA1',
    other: '\uD83D\uDCCC',
  };

  return (
    <section className="tab-panel active">
      <header className="tab-header">
        <h1>Today's Schedule</h1>
        <p className="sub-header">{dateStr}</p>
      </header>

      <div className="timeline">
        {schedule.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📅</div>
            <h3>Schedule Empty</h3>
            <p>Add some tasks to see your timeline!</p>
          </div>
        ) : (
          schedule.map((item, i) => (
            <div key={i} className={`timeline-item ${item.type}`}>
              <div className="timeline-dot" />
              <div className="timeline-content">
                <div className="timeline-time">
                  {item.time === 'All Day' ? 'All Day' : formatTime(item.time)}
                </div>
                <div className="timeline-title">
                  {iconMap[item.type] || iconMap.other} {item.title}
                </div>
                {item.subject && (
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', display: 'block', marginTop: 5 }}>
                    {item.subject}
                  </span>
                )}
                {item.status === 'completed' && (
                  <span style={{ color: 'var(--success)', fontSize: '0.8rem', fontWeight: 'bold' }}>[COMPLETED]</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
