/* ============================================================
   achievements.js - نظام الإنجازات
   ============================================================ */

const Achievements = {
    // ---- قائمة الإنجازات (من config.js) ----
    list: ACHIEVEMENTS,

    // ---- التحقق من جميع الإنجازات ----
    checkAll() {
        const stats = Storage.getStats();
        let newAchievements = [];

        this.list.forEach(achievement => {
            // تخطي الإنجازات المفتوحة سابقاً
            if (stats.achievements.includes(achievement.id)) return;

            // التحقق من تحقق الشرط
            if (achievement.condition(stats)) {
                stats.achievements.push(achievement.id);
                newAchievements.push(achievement);
            }
        });

        if (newAchievements.length > 0) {
            Storage.saveStats(stats);

            // عرض كل إنجاز جديد
            newAchievements.forEach((achievement, index) => {
                setTimeout(() => {
                    this.showAchievementToast(achievement);
                    Gamification.rewardAchievement();
                }, index * 3500);
            });
        }
    },

    // ---- عرض إشعار الإنجاز ----
    showAchievementToast(achievement) {
        const toast = document.getElementById('achievement-toast');
        document.getElementById('toast-title').textContent = '🏆 إنجاز جديد!';
        document.getElementById('toast-message').textContent = `${achievement.icon} ${achievement.name}: ${achievement.description}`;
        toast.classList.remove('hidden');

        // إعادة تشغيل الأنيميشن
        toast.style.animation = 'none';
        toast.offsetHeight;
        toast.style.animation = 'toastIn 0.4s ease, toastOut 0.4s ease 3s forwards';

        setTimeout(() => toast.classList.add('hidden'), 3400);
    },

    // ---- عرض جميع الإنجازات في الصفحة ----
    renderAll() {
        const stats = Storage.getStats();
        const grid = document.getElementById('achievements-grid');

        if (!grid) return;

        grid.innerHTML = '';

        this.list.forEach(achievement => {
            const isUnlocked = stats.achievements.includes(achievement.id);
            const card = document.createElement('div');
            card.className = `achievement-card ${isUnlocked ? 'unlocked' : 'locked'}`;

            card.innerHTML = `
                <div class="achievement-icon">
                    ${isUnlocked ? achievement.icon : '🔒'}
                </div>
                <div class="achievement-info">
                    <strong>${isUnlocked ? achievement.name : '???'}</strong>
                    <span>${isUnlocked ? achievement.description : 'لم تكتشف هذا الإنجاز بعد'}</span>
                </div>
            `;

            grid.appendChild(card);
        });
    },

    // ---- الحصول على عدد الإنجازات المفتوحة ----
    getUnlockedCount() {
        const stats = Storage.getStats();
        return stats.achievements.length;
    },

    // ---- الحصول على العدد الإجمالي للإنجازات ----
    getTotalCount() {
        return this.list.length;
    }
};
