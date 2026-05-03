// Main Application Controller

let appSettings = {
    city: 'Islamabad',
    country: 'PK',
    method: 2
};

document.addEventListener('DOMContentLoaded', () => {
    // Hide loading screen after a short delay
    setTimeout(() => {
        document.getElementById('loading-screen').classList.add('hidden');
        document.getElementById('app').classList.remove('hidden');
        initApp();
    }, 1500);
});

function initApp() {
    loadSettings();
    updateGreeting();
    
    // Initialize components if their init functions exist
    if (typeof initPrayers === 'function') initPrayers();
    if (typeof loadTasks === 'function') loadTasks();
    if (typeof loadDashboardData === 'function') loadDashboardData();
    if (typeof loadSchedule === 'function') loadSchedule();
    if (typeof initVoice === 'function') initVoice();
    
    // Refresh dashboard data periodically
    setInterval(updateGreeting, 60000);
}

function updateGreeting() {
    const hour = new Date().getHours();
    let timeGreeting = 'Good Evening';
    if (hour >= 5 && hour < 12) timeGreeting = 'Good Morning';
    else if (hour >= 12 && hour < 17) timeGreeting = 'Good Afternoon';
    
    document.getElementById('greeting').textContent = `${timeGreeting}, Scholar`;
    
    const dateOpts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('current-date').textContent = new Date().toLocaleDateString(undefined, dateOpts);
}

// Navigation
function switchTab(tabId) {
    // Update nav buttons
    document.querySelectorAll('.nav-btn, .bottom-btn').forEach(btn => {
        if (btn.dataset.tab === tabId) {
            btn.classList.add('active');
        } else if (btn.dataset.tab) {
            btn.classList.remove('active');
        }
    });
    
    // Update panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.classList.remove('active');
    });
    document.getElementById(`tab-${tabId}`).classList.add('active');
    
    // Refresh specific tab data if needed
    if (tabId === 'dashboard') loadDashboardData();
    if (tabId === 'schedule') loadSchedule();
    if (tabId === 'tasks') loadTasks();
    if (tabId === 'prayers') initPrayers();
}

// Dashboard Data
async function loadDashboardData() {
    try {
        const statsData = await apiCall('/api/tasks/stats');
        const dashPending = document.getElementById('dash-pending-tasks');
        const dashOverdue = document.getElementById('dash-overdue');
        
        if (dashPending) {
            dashPending.textContent = statsData.stats.pending + statsData.stats.in_progress;
            dashPending.setAttribute('data-target', statsData.stats.pending + statsData.stats.in_progress);
        }
        
        if (dashOverdue && statsData.stats.overdue > 0) {
            dashOverdue.textContent = `${statsData.stats.overdue} overdue!`;
            dashOverdue.style.color = 'var(--danger)';
        } else if (dashOverdue) {
            dashOverdue.textContent = 'All caught up';
            dashOverdue.style.color = 'var(--text-secondary)';
        }
        
        // Load today's tasks for dashboard preview
        const todayData = await apiCall('/api/tasks/today');
        const dashTaskList = document.getElementById('dash-tasks-list');
        
        if (dashTaskList) {
            if (!todayData.tasks || todayData.tasks.length === 0) {
                dashTaskList.innerHTML = '<p class="empty-state-small">No tasks due today. Enjoy your day! 🎉</p>';
            } else {
                dashTaskList.innerHTML = todayData.tasks.slice(0, 3).map(task => `
                    <div class="task-item priority-${task.priority} ${task.status === 'completed' ? 'completed' : ''}">
                        <div class="task-content">
                            <div class="task-title">${escapeHTML(task.title)}</div>
                            <div class="task-meta">
                                <span>${task.due_time ? formatTime(task.due_time) : 'Today'}</span>
                            </div>
                        </div>
                    </div>
                `).join('');
            }
        }
        
    } catch (error) {
        console.error('Failed to load dashboard data', error);
    }
}

// Settings Modal
function openSettings() {
    document.getElementById('setting-city').value = appSettings.city;
    document.getElementById('setting-country').value = appSettings.country;
    document.getElementById('setting-method').value = appSettings.method;
    document.getElementById('settings-modal').classList.remove('hidden');
}

function closeSettings() {
    document.getElementById('settings-modal').classList.add('hidden');
}

function loadSettings() {
    const saved = localStorage.getItem('jarvis_settings');
    if (saved) {
        try {
            appSettings = { ...appSettings, ...JSON.parse(saved) };
        } catch (e) {
            console.error('Failed to parse settings');
        }
    }
}

function saveSettings() {
    appSettings.city = document.getElementById('setting-city').value.trim() || 'Islamabad';
    appSettings.country = document.getElementById('setting-country').value.trim().toUpperCase() || 'PK';
    appSettings.method = parseInt(document.getElementById('setting-method').value) || 2;
    
    localStorage.setItem('jarvis_settings', JSON.stringify(appSettings));
    closeSettings();
    showToast('Settings saved successfully', 'success');
    
    // Refresh prayer data
    if (typeof initPrayers === 'function') initPrayers();
    if (typeof loadSchedule === 'function') loadSchedule();
}
