/* ============================================================
   storage.js - إدارة Local Storage
   يوفر دوال لحفظ واسترجاع وحذف البيانات من Local Storage
   ============================================================ */

const Storage = {
    // ---- المفاتيح المستخدمة في Local Storage ----
    KEYS: {
        user: 'linguaai_user',
        stats: 'linguaai_stats',
        apiKey: 'linguaai_api_key',
        chatHistory: 'linguaai_chat_history',
        settings: 'linguaai_settings',
        achievements: 'linguaai_achievements',
        lastActiveDate: 'linguaai_last_active',
        weeklyActivity: 'linguaai_weekly_activity'
    },

    // ---- حفظ البيانات ----
    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('Storage save error:', e);
            return false;
        }
    },

    // ---- استرجاع البيانات ----
    get(key, defaultValue = null) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultValue;
        } catch (e) {
            console.error('Storage get error:', e);
            return defaultValue;
        }
    },

    // ---- حذف بيانات ----
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('Storage remove error:', e);
            return false;
        }
    },

    // ---- مسح جميع بيانات التطبيق ----
    clearAll() {
        Object.values(this.KEYS).forEach(key => this.remove(key));
    },

    // ---- حفظ بيانات المستخدم ----
    saveUser(userData) {
        return this.save(this.KEYS.user, userData);
    },

    // ---- استرجاع بيانات المستخدم ----
    getUser() {
        return this.get(this.KEYS.user, null);
    },

    // ---- حفظ الإحصائيات ----
    saveStats(stats) {
        return this.save(this.KEYS.stats, stats);
    },

    // ---- استرجاع الإحصائيات ----
    getStats() {
        return this.get(this.KEYS.stats, {
            level: 1,
            xp: 0,
            totalXP: 0,
            messagesSent: 0,
            exercisesCompleted: 0,
            quizzesCompleted: 0,
            perfectQuiz: false,
            correctionsUsed: 0,
            wordsLearned: 0,
            streak: 0,
            achievements: []
        });
    },

    // ---- حفظ API Key ----
    saveAPIKey(key) {
        return this.save(this.KEYS.apiKey, key);
    },

    // ---- استرجاع API Key ----
    getAPIKey() {
        return this.get(this.KEYS.apiKey, 'AQ.Ab8RN6KxhGwAPXGGLygiiPEJ07KG9UZjD_j8JVYYUSQ3zgkOsw');
    },

    // ---- حفظ سجل الدردشة ----
    saveChatHistory(messages) {
        // نحتفظ بآخر 100 رسالة فقط
        const trimmed = messages.slice(-100);
        return this.save(this.KEYS.chatHistory, trimmed);
    },

    // ---- استرجاع سجل الدردشة ----
    getChatHistory() {
        return this.get(this.KEYS.chatHistory, []);
    },

    // ---- حفظ الإعدادات ----
    saveSettings(settings) {
        return this.save(this.KEYS.settings, settings);
    },

    // ---- استرجاع الإعدادات ----
    getSettings() {
        return this.get(this.KEYS.settings, {
            darkMode: false,
            fontSize: 'medium'
        });
    },

    // ---- حفظ آخر يوم نشاط ----
    saveLastActiveDate(dateStr) {
        return this.save(this.KEYS.lastActiveDate, dateStr);
    },

    // ---- استرجاع آخر يوم نشاط ----
    getLastActiveDate() {
        return this.get(this.KEYS.lastActiveDate, null);
    },

    // ---- حفظ النشاط الأسبوعي ----
    saveWeeklyActivity(activity) {
        return this.save(this.KEYS.weeklyActivity, activity);
    },

    // ---- استرجاع النشاط الأسبوعي ----
    getWeeklyActivity() {
        return this.get(this.KEYS.weeklyActivity, []);
    }
};
