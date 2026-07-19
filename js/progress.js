/* ============================================================
   progress.js - صفحة الإحصائيات والتقدم
   ============================================================ */

const Progress = {
    // ---- تهيئة ----
    init() {
        // لا حاجة لتهيئة خاصة - يتم التحديث عند فتح الصفحة
    },

    // ---- تحديث جميع الإحصائيات ----
    update() {
        const stats = Storage.getStats();

        // تحديث البطاقات
        document.getElementById('stat-streak').textContent = stats.streak;
        document.getElementById('stat-xp').textContent = stats.totalXP;
        document.getElementById('stat-exercises').textContent = stats.exercisesCompleted;
        document.getElementById('stat-messages').textContent = stats.messagesSent;

        // تحديث الرسم البياني الأسبوعي
        this.renderWeeklyChart();
    },

    // ---- رسم النشاط الأسبوعي ----
    renderWeeklyChart() {
        const chart = document.getElementById('weekly-chart');
        if (!chart) return;

        const weeklyActivity = Storage.getWeeklyActivity();

        // إنشاء خريطة لآخر 7 أيام
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            const dayName = DAY_NAMES_AR[d.getDay()];
            const entry = weeklyActivity.find(a => a.date === dateStr);
            days.push({
                date: dateStr,
                dayName: dayName,
                count: entry ? entry.count : 0
            });
        }

        // إيجاد القيمة القصوى للقياس
        const maxCount = Math.max(...days.map(d => d.count), 1);

        chart.innerHTML = '';

        days.forEach(day => {
            const heightPercent = Math.max((day.count / maxCount) * 100, 4);
            const isToday = day.date === new Date().toISOString().split('T')[0];

            const dayDiv = document.createElement('div');
            dayDiv.className = 'chart-day';
            dayDiv.innerHTML = `
                <span class="chart-bar-value">${day.count}</span>
                <div class="chart-bar" style="height: ${heightPercent}%; ${isToday ? 'background: var(--primary-light);' : ''}"></div>
                <span class="chart-bar-label">${day.dayName}</span>
            `;
            chart.appendChild(dayDiv);
        });
    }
};
