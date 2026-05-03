import { useState, useEffect, useCallback } from 'react';
import { apiCall, formatTime, formatCountdown } from '../lib/api';
import type { PrayerTimes, NextPrayer, PrayerLog } from '../lib/types';

interface Props {
  settings: { city: string; country: string; method: number };
}

const PRAYER_NAMES = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export default function Prayers({ settings }: Props) {
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(null);
  const [nextPrayer, setNextPrayer] = useState<NextPrayer | null>(null);
  const [prayerLog, setPrayerLog] = useState<Record<string, boolean>>({});
  const [countdown, setCountdown] = useState(0);

  const loadData = useCallback(async () => {
    try {
      const [prayerData, logData] = await Promise.all([
        apiCall(`/prayers?city=${encodeURIComponent(settings.city)}&country=${encodeURIComponent(settings.country)}&method=${settings.method}`),
        apiCall('/prayers/log'),
      ]);

      setPrayerTimes(prayerData.prayer_times);
      setNextPrayer(prayerData.next_prayer);
      setCountdown(prayerData.next_prayer.remaining_seconds);

      const log: Record<string, boolean> = {};
      (logData.log || []).forEach((l: PrayerLog) => {
        log[l.prayer_name] = l.completed;
      });
      setPrayerLog(log);
    } catch (err) {
      console.error('Prayer load error:', err);
    }
  }, [settings]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const togglePrayer = async (name: string) => {
    if (name === 'Sunrise') return;
    try {
      await apiCall('/prayers/toggle', 'POST', { prayer_name: name });
      loadData();
    } catch (err) {
      console.error('Toggle prayer error:', err);
    }
  };

  const completedCount = PRAYER_NAMES.filter((n) => n !== 'Sunrise' && prayerLog[n]).length;
  const percentage = (completedCount / 5) * 100;
  const circumference = 339.292;
  const offset = circumference - (percentage / 100) * circumference;

  const now = new Date();
  const currentTimeStr = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
  let currentPrayer = '';
  if (prayerTimes) {
    const prayers = prayerTimes.prayers;
    for (let i = 0; i < PRAYER_NAMES.length - 1; i++) {
      const p1 = PRAYER_NAMES[i];
      const p2 = PRAYER_NAMES[i + 1];
      if (p1 !== 'Sunrise' && p2 !== 'Sunrise') {
        const t1 = (prayers[p1] || '').split(' ')[0];
        const t2 = (prayers[p2] || '').split(' ')[0];
        if (currentTimeStr >= t1 && currentTimeStr < t2) {
          currentPrayer = p1;
          break;
        }
      }
    }
    if (!currentPrayer && currentTimeStr >= (prayers['Isha'] || '').split(' ')[0]) {
      currentPrayer = 'Isha';
    }
  }

  return (
    <section className="tab-panel active">
      <header className="tab-header">
        <h1>Prayer Times</h1>
        <p className="sub-header">{settings.city}, {settings.country}</p>
      </header>

      <div className="next-prayer-hero">
        <p className="hero-label">Next Prayer</p>
        <h2 className="hero-value">{nextPrayer?.name || 'Loading...'}</h2>
        <div className="hero-countdown">{formatCountdown(countdown)}</div>
        <div className="prayer-progress-ring">
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="6" />
            <circle cx="60" cy="60" r="54" fill="none" stroke="#00d4ff" strokeWidth="6" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 60 60)" />
          </svg>
          <div className="ring-text">{completedCount}/5</div>
        </div>
      </div>

      {prayerTimes && (
        <p className="hijri-date">{prayerTimes.hijri_month} {prayerTimes.hijri}</p>
      )}

      <div className="prayer-grid">
        {prayerTimes && PRAYER_NAMES.map((name) => {
          const time = prayerTimes.prayers[name] || 'N/A';
          const cleanTime = time.split(' ')[0];
          const isCompleted = !!prayerLog[name];
          const isSunrise = name === 'Sunrise';
          const isCurrent = name === currentPrayer;

          return (
            <div
              key={name}
              className={`prayer-card ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
              onClick={() => togglePrayer(name)}
            >
              <div className="prayer-name">{name}</div>
              <div className="prayer-time">{formatTime(cleanTime)}</div>
              <div className="prayer-status">
                {isSunrise ? '\uD83C\uDF05' : isCompleted ? '\u2705' : '\u23F3'}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
