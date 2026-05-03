// Prayer Times Controller

let nextPrayerTimer = null;
let prayerDataCache = null;

async function initPrayers() {
    try {
        document.getElementById('prayer-location').textContent = `${appSettings.city}, ${appSettings.country}`;
        
        const data = await apiCall(`/api/prayers?city=${encodeURIComponent(appSettings.city)}&country=${encodeURIComponent(appSettings.country)}&method=${appSettings.method}`);
        prayerDataCache = data;
        
        const logData = await apiCall('/api/prayers/log');
        const log = {};
        logData.log.forEach(l => { log[l.prayer_name] = l.completed; });
        
        renderPrayers(data.prayer_times, log);
        startCountdown(data.next_prayer);
        
        document.getElementById('hijri-date').textContent = `${data.prayer_times.hijri_month} ${data.prayer_times.hijri}`;
        
    } catch (error) {
        console.error('Failed to load prayer times', error);
        document.getElementById('next-prayer-name').textContent = 'Error';
        document.getElementById('prayer-countdown').textContent = '--:--:--';
    }
}

function renderPrayers(data, log) {
    const container = document.getElementById('prayer-cards');
    const prayers = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    
    let completedCount = 0;
    let html = '';
    
    // Find current prayer visually
    const now = new Date();
    const currentTimeStr = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    let currentPrayer = '';
    
    for (let i = 0; i < prayers.length - 1; i++) {
        const p1 = prayers[i];
        const p2 = prayers[i+1];
        if (p1 !== 'Sunrise' && p2 !== 'Sunrise') {
            const t1 = data.prayers[p1].split(' ')[0];
            const t2 = data.prayers[p2].split(' ')[0];
            if (currentTimeStr >= t1 && currentTimeStr < t2) {
                currentPrayer = p1;
                break;
            }
        }
    }
    if (!currentPrayer && currentTimeStr >= data.prayers['Isha'].split(' ')[0]) {
        currentPrayer = 'Isha';
    }

    prayers.forEach(name => {
        const time = data.prayers[name];
        const cleanTime = time.split(' ')[0];
        const isCompleted = log[name] === 1;
        const isSunrise = name === 'Sunrise';
        
        if (isCompleted && !isSunrise) completedCount++;
        
        const cardClass = `prayer-card ${isCompleted ? 'completed' : ''} ${name === currentPrayer ? 'current' : ''}`;
        
        html += `
            <div class="${cardClass}" ${!isSunrise ? `onclick="togglePrayerCompletion('${name}')"` : ''}>
                <div class="prayer-name">${name}</div>
                <div class="prayer-time">${formatTime(cleanTime)}</div>
                <div class="prayer-status">
                    ${isSunrise ? '🌅' : (isCompleted ? '✅' : '⏳')}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
    
    // Update progress ring
    document.getElementById('prayers-completed-count').textContent = `${completedCount}/5`;
    const dashProgressText = document.getElementById('dash-prayers-done');
    if (dashProgressText) dashProgressText.textContent = `${completedCount}/5`;
    
    const percentage = (completedCount / 5) * 100;
    const dashProgressFill = document.getElementById('dash-prayer-progress');
    if (dashProgressFill) dashProgressFill.style.width = `${percentage}%`;
    
    const circle = document.getElementById('prayer-progress-circle');
    if (circle) {
        const circumference = 339.292; // 2 * pi * 54
        const offset = circumference - (percentage / 100) * circumference;
        circle.style.strokeDashoffset = offset;
    }
}

async function togglePrayerCompletion(name) {
    if (name === 'Sunrise') return;
    try {
        await apiCall('/api/prayers/toggle', 'POST', { prayer_name: name });
        initPrayers(); // Refresh
    } catch (error) {
        console.error('Failed to toggle prayer', error);
    }
}

function startCountdown(nextPrayer) {
    if (nextPrayerTimer) clearInterval(nextPrayerTimer);
    
    let remaining = nextPrayer.remaining_seconds;
    
    const updateDisplays = () => {
        document.getElementById('next-prayer-name').textContent = nextPrayer.name;
        document.getElementById('prayer-countdown').textContent = formatCountdown(remaining);
        
        const dashNext = document.getElementById('dash-next-prayer');
        const dashCount = document.getElementById('dash-prayer-countdown');
        if (dashNext) dashNext.textContent = nextPrayer.name;
        if (dashCount) dashCount.textContent = formatCountdown(remaining);
    };
    
    updateDisplays();
    
    nextPrayerTimer = setInterval(() => {
        remaining--;
        if (remaining <= 0) {
            clearInterval(nextPrayerTimer);
            initPrayers(); // Fetch new next prayer
        } else {
            updateDisplays();
        }
    }, 1000);
}
