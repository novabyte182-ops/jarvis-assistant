import { useState, useEffect } from 'react';
import type { Task } from '../lib/types';

interface Props {
  task: Task | null;
  onSave: (data: Partial<Task>) => void;
  onClose: () => void;
}

export default function TaskModal({ task, onSave, onClose }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Task['category']>('other');
  const [priority, setPriority] = useState<Task['priority']>('medium');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [subject, setSubject] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setCategory(task.category);
      setPriority(task.priority);
      setDueDate(task.due_date || '');
      setDueTime(task.due_time || '');
      setSubject(task.subject);
    } else {
      setTitle('');
      setDescription('');
      setCategory('other');
      setPriority('medium');
      setDueDate('');
      setDueTime('');
      setSubject('');
    }
  }, [task]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...task,
      title,
      description,
      category,
      priority,
      due_date: dueDate || null,
      due_time: dueTime || null,
      subject,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{task ? 'Edit Task' : 'Add New Task'}</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form id="task-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="task-title">Title *</label>
            <input id="task-title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Complete Data Structures Assignment" />
          </div>
          <div className="form-group">
            <label htmlFor="task-desc">Description</label>
            <textarea id="task-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional details..." />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="task-category">Category</label>
              <select id="task-category" value={category} onChange={(e) => setCategory(e.target.value as Task['category'])}>
                <option value="academic">Academic</option>
                <option value="personal">Personal</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="task-priority">Priority</label>
              <select id="task-priority" value={priority} onChange={(e) => setPriority(e.target.value as Task['priority'])}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="task-date">Due Date</label>
              <input id="task-date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="task-time">Due Time</label>
              <input id="task-time" type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="task-subject">Subject (Academic)</label>
            <input id="task-subject" type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Data Structures, Calculus" />
          </div>
          <div className="form-actions">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">Save Task</button>
          </div>
        </form>
      </div>
    </div>
  );
}
