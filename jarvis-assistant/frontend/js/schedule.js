// Schedule Timeline Controller

async function loadSchedule() {
    try {
        const dateOpts = { weekday: 'long', month: 'long', day: 'numeric' };
        document.getElementById('schedule-date').textContent = new Date().toLocaleDateString(undefined, dateOpts);
        
        const data = await apiCall(`/api/schedule/today?city=${encodeURIComponent(appSettings.city)}&country=${encodeURIComponent(appSettings.country)}`);
        renderSchedule(data.schedule);
    } catch (error) {
        console.error('Failed to load schedule', error);
    }
}

function renderSchedule(scheduleItems) {
    const timeline = document.getElementById('schedule-timeline');
    
    if (!scheduleItems || scheduleItems.length === 0) {
        timeline.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📅</div>
                <h3>Schedule Empty</h3>
                <p>Add some tasks to see your timeline!</p>
            </div>
        `;
        return;
    }
    
    timeline.innerHTML = scheduleItems.map(item => {
        const iconMap = {
            'prayer': '🕌',
            'academic': '📚',
            'personal': '👤',
            'suggestion': '💡',
            'other': '📌'
        };
        const icon = iconMap[item.type] || iconMap.other;
        
        let extraInfo = '';
        if (item.subject) extraInfo = `<span style="color: var(--text-secondary); font-size: 0.85rem; display: block; margin-top: 5px;">${item.subject}</span>`;
        if (item.status === 'completed') extraInfo += `<span style="color: var(--success); font-size: 0.8rem; font-weight: bold;">[COMPLETED]</span>`;
        
        return `
            <div class="timeline-item ${item.type}">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                    <div class="timeline-time">${item.time === 'All Day' ? 'All Day' : formatTime(item.time)}</div>
                    <div class="timeline-title">${icon} ${escapeHTML(item.title)}</div>
                    ${extraInfo}
                </div>
            </div>
        `;
    }).join('');
}
