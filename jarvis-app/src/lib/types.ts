export interface Task {
  id: string;
  title: string;
  description: string;
  category: 'academic' | 'personal' | 'prayer' | 'other';
  priority: 'high' | 'medium' | 'low';
  due_date: string | null;
  due_time: string | null;
  subject: string;
  status: 'pending' | 'in_progress' | 'completed';
  created_at: string;
  completed_at: string | null;
}

export interface PrayerLog {
  id: string;
  prayer_name: string;
  date: string;
  completed: boolean;
  completed_at: string | null;
}

export interface PrayerTimes {
  prayers: Record<string, string>;
  date: string;
  hijri: string;
  hijri_month: string;
  city: string;
  country: string;
  method: number;
}

export interface NextPrayer {
  name: string;
  time: string;
  remaining_seconds: number;
}

export interface ScheduleItem {
  time: string;
  title: string;
  type: string;
  status: string;
  task_id?: string;
  priority?: string;
  subject?: string;
}

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  in_progress: number;
  overdue: number;
  today: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export type TabId = 'dashboard' | 'chat' | 'tasks' | 'prayers' | 'schedule';

export interface AppSettings {
  city: string;
  country: string;
  method: number;
}
