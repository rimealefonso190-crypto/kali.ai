/* ============================================================
   gamification.js - نظام XP، المستويات، و Streak اليومي
   ============================================================ */

const Gamification = {
    // ---- إضافة XP للمستخدم ----
    addXP(amount) {
        const stats = Storage.getStats();
        stats.xp += amount;
        stats.totalXP += amount;

        // التحقق من رفع المستوى
        let xpForNextLevel = getXPForLevel(stats.level);
        let leveledUp = false;

        while (stats.xp >= xpForNextLevel) {
            stats.xp -= xpForNextLevel;
            stats.level++;
            leveledUp = true;
            xpForNextLevel = getXPForLevel(stats.level);
        }

        Storage.saveStats(stats);
        this.updateXPBar(stats);
        this.updateLevelBadge(stats);

        if (leveledUp) {
            this.showLevelUp(stats.level);
        }

        return stats;
    },

    // ---- تحديث شريط XP في الواجهة ----
    updateXPBar(stats) {
        const xpForLevel = getXPForLevel(stats.level);
        const percentage = Math.min((stats.xp / xpForLevel) * 100, 100);
        document.getElementById('xp-bar').style.width = percentage + '%';
        document.getElementById('xp-text').textContent = `${stats.xp} / ${xpForLevel} XP`;
    },

    // ---- تحديث شارة المستوى ----
    updateLevelBadge(stats) {
        document.getElementById('level-badge').textContent = `Lv. ${stats.level}`;
        document.getElementById('sidebar-level').textContent = `Lv. ${stats.level}`;
    },

    // ---- عرض إشعار رفع المستوى ----
    showLevelUp(newLevel) {
        const toast = document.getElementById('achievement-toast');
        document.getElementById('toast-title').textContent = '🎉 رفع مستوى!';
        document.getElementById('toast-message').textContent = `وصلت إلى المستوى ${newLevel}!`;
        toast.classList.remove('hidden');

        // إعادة تشغيل الأنيميشن
        toast.style.animation = 'none';
        toast.offsetHeight;
        toast.style.animation = 'toastIn 0.4s ease, toastOut 0.4s ease 3s forwards';

        setTimeout(() => toast.classList.add('hidden'), 3400);

        // التحقق من إنجازات المستوى
        Achievements.checkAll();
    },

    // ---- نظام Streak اليومي ----
    checkStreak() {
        const today = new Date().toISOString().split('T')[0];
        const lastActive = Storage.getLastActiveDate();
        const stats = Storage.getStats();

        if (!lastActive) {
            // أول يوم نشاط
            stats.streak = 1;
            Storage.saveStats(stats);
            Storage.saveLastActiveDate(today);
            this.updateStreakUI(stats.streak);
            this.trackDailyActivity();
            return;
        }

        if (lastActive === today) {
            // اليوم نفسه - لا تغيير
            return;
        }

        const lastDate = new Date(lastActive);
        const todayDate = new Date(today);
        const diffDays = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
            // يوم متتالي - زيادة الـ Streak
            stats.streak++;
            Storage.saveStats(stats);
            Storage.saveLastActiveDate(today);

            // مكافأة الـ Streak اليومي
            if (stats.streak > 1) {
                this.addXP(LEVEL_CONFIG.rewards.dailyStreak);
            }

            this.updateStreakUI(stats.streak);

            // إنجازات الـ Streak
            if (stats.streak === 3 || stats.streak === 7 || stats.streak === 30) {
                Achievements.checkAll();
            }
        } else if (diffDays > 1) {
            // انقطع الـ Streak
            stats.streak = 1;
            Storage.saveStats(stats);
            Storage.saveLastActiveDate(today);
            this.updateStreakUI(stats.streak);
        }

        this.trackDailyActivity();
    },

    // ---- تحديث واجهة الـ Streak ----
    updateStreakUI(streak) {
        document.getElementById('streak-count').textContent = streak;
    },

    // ---- تتبع النشاط اليومي للرسم البياني ----
    trackDailyActivity() {
        const today = new Date().toISOString().split('T')[0];
        let weeklyActivity = Storage.getWeeklyActivity();

        // البحث عن اليوم الحالي
        const todayEntry = weeklyActivity.find(a => a.date === today);
        if (todayEntry) {
            todayEntry.count++;
        } else {
            weeklyActivity.push({ date: today, count: 1 });
        }

        // الاحتفاظ بآخر 7 أيام فقط
        if (weeklyActivity.length > 7) {
            weeklyActivity = weeklyActivity.slice(-7);
        }

        Storage.saveWeeklyActivity(weeklyActivity);
    },

    // ---- مكافأة: إرسال رسالة ----
    rewardMessage() {
        return this.addXP(LEVEL_CONFIG.rewards.messageSent);
    },

    // ---- مكافأة: إكمال تمرين ----
    rewardExercise() {
        const stats = Storage.getStats();
        stats.exercisesCompleted++;
        Storage.saveStats(stats);
        return this.addXP(LEVEL_CONFIG.rewards.exerciseCompleted);
    },

    // ---- مكافأة: إجابة صحيحة في التمرين ----
    rewardExerciseCorrect() {
        return this.addXP(LEVEL_CONFIG.rewards.exerciseCorrect);
    },

    // ---- مكافأة: إكمال اختبار ----
    rewardQuiz() {
        const stats = Storage.getStats();
        stats.quizzesCompleted++;
        Storage.saveStats(stats);
        return this.addXP(LEVEL_CONFIG.rewards.quizCompleted);
    },

    // ---- مكافأة: إجابة صحيحة في الاختبار ----
    rewardQuizCorrect() {
        return this.addXP(LEVEL_CONFIG.rewards.quizCorrect);
    },

    // ---- مكافأة: استخدام تصحيح الأخطاء ----
    rewardCorrection() {
        const stats = Storage.getStats();
        stats.correctionsUsed++;
        Storage.saveStats(stats);
        return this.addXP(LEVEL_CONFIG.rewards.correctionUsed);
    },

    // ---- مكافأة: إنجاز جديد ----
    rewardAchievement() {
        return this.addXP(LEVEL_CONFIG.rewards.achievement);
    },

    // ---- مكافأة: تعلم كلمة جديدة ----
    rewardNewWords(count) {
        const stats = Storage.getStats();
        stats.wordsLearned += count;
        Storage.saveStats(stats);
        // لا نضيف XP مباشرة للكلمات
    }
};
