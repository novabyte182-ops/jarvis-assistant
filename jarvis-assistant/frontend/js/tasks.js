// Task Management Controller

let currentFilter = 'all';

async function loadTasks() {
    try {
        const query = currentFilter !== 'all' ? `?${currentFilter === 'completed' ? 'status=completed' : 'category=' + currentFilter}` : '';
        const data = await apiCall(`/api/tasks${query}`);
        renderTasks(data.tasks);
    } catch (error) {
        console.error('Failed to load tasks', error);
    }
}

function renderTasks(tasks) {
    const list = document.getElementById('tasks-list');
    
    if (!tasks || tasks.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📋</div>
                <h3>No Tasks Found</h3>
                <p>You have a clean slate!</p>
            </div>
        `;
        return;
    }
    
    list.innerHTML = tasks.map(task => {
        const isCompleted = task.status === 'completed';
        const dateStr = task.due_date ? formatDate(task.due_date) : '';
        const timeStr = task.due_time ? formatTime(task.due_time) : '';
        const metaInfo = [dateStr, timeStr, task.subject].filter(Boolean).join(' • ');
        
        return `
            <div class="task-item priority-${task.priority} ${isCompleted ? 'completed' : ''}" id="task-${task.id}">
                <div class="task-checkbox" onclick="toggleTask('${task.id}', '${task.status}')"></div>
                <div class="task-content" onclick="editTask('${task.id}')">
                    <div class="task-title">${escapeHTML(task.title)}</div>
                    ${metaInfo ? `<div class="task-meta"><span>${metaInfo}</span></div>` : ''}
                </div>
                <div class="task-actions">
                    <button class="btn-icon delete" onclick="deleteTask('${task.id}')" title="Delete">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function filterTasks(filter, btn) {
    currentFilter = filter;
    
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    if (btn) btn.classList.add('active');
    
    loadTasks();
}

async function toggleTask(taskId, currentStatus) {
    try {
        const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
        await apiCall(`/api/tasks/${taskId}`, 'PUT', { status: newStatus });
        loadTasks(); // Refresh list
        if (document.getElementById('tab-dashboard').classList.contains('active')) {
            loadDashboardData();
        }
    } catch (error) {
        console.error('Toggle failed', error);
    }
}

async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        await apiCall(`/api/tasks/${taskId}`, 'DELETE');
        showToast('Task deleted');
        loadTasks();
    } catch (error) {
        console.error('Delete failed', error);
    }
}

// Modal handling
function openTaskModal(initialTitle = '') {
    document.getElementById('task-form').reset();
    document.getElementById('task-edit-id').value = '';
    document.getElementById('task-modal-title').textContent = 'Add New Task';
    
    if (initialTitle) {
        document.getElementById('task-title').value = initialTitle;
    }
    
    document.getElementById('task-modal').classList.remove('hidden');
    document.getElementById('task-title').focus();
}

function closeTaskModal() {
    document.getElementById('task-modal').classList.add('hidden');
}

async function editTask(taskId) {
    try {
        const data = await apiCall(`/api/tasks/${taskId}`);
        const task = data.task;
        
        document.getElementById('task-edit-id').value = task.id;
        document.getElementById('task-modal-title').textContent = 'Edit Task';
        
        document.getElementById('task-title').value = task.title;
        document.getElementById('task-desc').value = task.description || '';
        document.getElementById('task-category').value = task.category || 'other';
        document.getElementById('task-priority').value = task.priority || 'medium';
        document.getElementById('task-date').value = task.due_date || '';
        document.getElementById('task-time').value = task.due_time || '';
        document.getElementById('task-subject').value = task.subject || '';
        
        document.getElementById('task-modal').classList.remove('hidden');
    } catch (error) {
        console.error('Load task failed', error);
    }
}

async function saveTask(e) {
    e.preventDefault();
    
    const taskId = document.getElementById('task-edit-id').value;
    const taskData = {
        title: document.getElementById('task-title').value,
        description: document.getElementById('task-desc').value,
        category: document.getElementById('task-category').value,
        priority: document.getElementById('task-priority').value,
        due_date: document.getElementById('task-date').value || null,
        due_time: document.getElementById('task-time').value || null,
        subject: document.getElementById('task-subject').value
    };
    
    try {
        if (taskId) {
            await apiCall(`/api/tasks/${taskId}`, 'PUT', taskData);
            showToast('Task updated', 'success');
        } else {
            await apiCall('/api/tasks', 'POST', taskData);
            showToast('Task created', 'success');
        }
        
        closeTaskModal();
        loadTasks();
        if (document.getElementById('tab-dashboard').classList.contains('active')) {
            loadDashboardData();
        }
    } catch (error) {
        console.error('Save failed', error);
    }
}
