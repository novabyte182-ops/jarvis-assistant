import { useState, useEffect, useCallback } from 'react';
import { apiCall, formatTime, formatDate } from '../lib/api';
import type { Task } from '../lib/types';
import TaskModal from './TaskModal';

interface Props {
  showToast: (msg: string, type?: string) => void;
}

export default function Tasks({ showToast }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState('all');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showModal, setShowModal] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      let query = '';
      if (filter === 'completed') query = '?status=completed';
      else if (filter !== 'all') query = `?category=${filter}`;
      const data = await apiCall(`/tasks${query}`);
      setTasks(data.tasks || []);
    } catch (err) {
      console.error('Load tasks error:', err);
    }
  }, [filter]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const toggleTask = async (taskId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
      await apiCall(`/tasks/${taskId}`, 'PUT', { status: newStatus });
      loadTasks();
    } catch (err) {
      console.error('Toggle error:', err);
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await apiCall(`/tasks/${taskId}`, 'DELETE');
      showToast('Task deleted');
      loadTasks();
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const saveTask = async (data: Partial<Task>) => {
    try {
      if (data.id) {
        await apiCall(`/tasks/${data.id}`, 'PUT', data);
        showToast('Task updated', 'success');
      } else {
        await apiCall('/tasks', 'POST', data);
        showToast('Task created', 'success');
      }
      setShowModal(false);
      setEditingTask(null);
      loadTasks();
    } catch (err) {
      console.error('Save error:', err);
    }
  };

  const openEdit = async (taskId: string) => {
    try {
      const data = await apiCall(`/tasks/${taskId}`);
      setEditingTask(data.task);
      setShowModal(true);
    } catch (err) {
      console.error('Edit error:', err);
    }
  };

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'academic', label: 'Academic' },
    { key: 'personal', label: 'Personal' },
    { key: 'completed', label: 'Completed' },
  ];

  return (
    <section className="tab-panel active">
      <header className="tab-header">
        <h1>Task Manager</h1>
        <button className="btn-primary" onClick={() => { setEditingTask(null); setShowModal(true); }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Task
        </button>
      </header>

      <div className="filter-bar">
        {filters.map((f) => (
          <button
            key={f.key}
            className={`filter-chip ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="tasks-list">
        {tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No Tasks Found</h3>
            <p>You have a clean slate!</p>
          </div>
        ) : (
          tasks.map((task) => {
            const isCompleted = task.status === 'completed';
            const metaInfo = [task.due_date ? formatDate(task.due_date) : '', task.due_time ? formatTime(task.due_time) : '', task.subject].filter(Boolean).join(' \u2022 ');
            return (
              <div key={task.id} className={`task-item priority-${task.priority} ${isCompleted ? 'completed' : ''}`}>
                <div className="task-checkbox" onClick={() => toggleTask(task.id, task.status)} />
                <div className="task-content" onClick={() => openEdit(task.id)}>
                  <div className="task-title">{task.title}</div>
                  {metaInfo && <div className="task-meta"><span>{metaInfo}</span></div>}
                </div>
                <div className="task-actions">
                  <button className="btn-icon delete" onClick={() => deleteTask(task.id)} title="Delete">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showModal && (
        <TaskModal task={editingTask} onSave={saveTask} onClose={() => { setShowModal(false); setEditingTask(null); }} />
      )}
    </section>
  );
}
