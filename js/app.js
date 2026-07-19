/* ============================================================
   app.js - الملف الرئيسي للتطبيق
   يقوم بتهيئة جميع الأنظمة وإدارة الأحداث العامة
   ============================================================ */

const App = {
    // ---- تهيئة التطبيق ----
    init() {
        // 1. تهيئة نظام المصادقة
        Auth.init();

        // 2. إذا كان المستخدم مسجلاً، نهيئ باقي الأنظمة
        if (Auth.isLoggedIn) {
            this.initSystems();
        }

        // 3. ربط الأحداث العامة
        this.bindGlobalEvents();

        // 4. مراقبة تغيير حالة المصادقة
        this.watchAuth();

        console.log('🚀 LinguaAI initialized successfully');
    },

    // ---- تهيئة جميع الأنظمة ----
    initSystems() {
        // التحقق من الـ Streak اليومي
        Gamification.checkStreak();

        // تهيئة الدردشة
        Chat.init();

        // تهيئة التمارين
        Exercises.init();

        // تهيئة الاختبارات
        Quiz.init();

        // تهيئة تصحيح الأخطاء
        Correction.init();

        // تهيئة الإحصائيات
        Progress.init();

        // تهيئة التنقل
        Navigation.init();

        // التحقق من الإنجازات
        Achievements.checkAll();

        // تحميل الإعدادات
        this.loadSettings();
    },

    // ---- ربط الأحداث العامة ----
    bindGlobalEvents() {
        // ---- الوضع الليلي ----
        document.getElementById('dark-mode-toggle').addEventListener('click', () => {
            this.toggleDarkMode();
        });

        // ---- نافذة API Key ----
        document.getElementById('api-key-btn').addEventListener('click', () => {
            this.openAPIModal();
        });

        document.querySelector('#api-modal .modal-close').addEventListener('click', () => {
            document.getElementById('api-modal').classList.add('hidden');
        });

        document.querySelector('#api-modal .modal-overlay').addEventListener('click', () => {
            document.getElementById('api-modal').classList.add('hidden');
        });

        // زر حفظ API Key
        document.getElementById('api-save-btn').addEventListener('click', () => {
            this.saveAPIKey();
        });

        // زر مسح API Key
        document.getElementById('api-clear-btn').addEventListener('click', () => {
            this.clearAPIKey();
        });

        // ---- نافذة التأكيد ----
        document.querySelector('#confirm-dialog .modal-close')?.addEventListener('click', () => {
            document.getElementById('confirm-dialog').classList.add('hidden');
        });

        document.querySelector('#confirm-dialog .modal-overlay')?.addEventListener('click', () => {
            document.getElementById('confirm-dialog').classList.add('hidden');
        });

        // ---- ضغط Escape لإغلاق النوافذ ----
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal:not(.hidden)').forEach(modal => {
                    modal.classList.add('hidden');
                });
            }
        });
    },

    // ---- مراقبة تغيير حالة المصادقة (للتطبيقات أحادية الصفحة) ----
    watchAuth() {
        // يمكن استخدام MutationObserver أو Event للتواصل بين الأنظمة
        window.addEventListener('auth-state-changed', (e) => {
            if (e.detail.loggedIn) {
                this.initSystems();
            }
        });
    },

    // ---- تبديل الوضع الليلي ----
    toggleDarkMode() {
        const html = document.documentElement;
        const isDark = html.getAttribute('data-theme') === 'dark';
        const settings = Storage.getSettings();
        const toggleBtn = document.getElementById('dark-mode-toggle');

        if (isDark) {
            html.removeAttribute('data-theme');
            settings.darkMode = false;
            toggleBtn.innerHTML = '<i class="fas fa-moon"></i>';
        } else {
            html.setAttribute('data-theme', 'dark');
            settings.darkMode = true;
            toggleBtn.innerHTML = '<i class="fas fa-sun"></i>';
        }

        Storage.saveSettings(settings);
    },

    // ---- تحميل الإعدادات ----
    loadSettings() {
        const settings = Storage.getSettings();
        const toggleBtn = document.getElementById('dark-mode-toggle');

        if (settings.darkMode) {
            document.documentElement.setAttribute('data-theme', 'dark');
            toggleBtn.innerHTML = '<i class="fas fa-sun"></i>';
        } else {
            document.documentElement.removeAttribute('data-theme');
            toggleBtn.innerHTML = '<i class="fas fa-moon"></i>';
        }
    },

    // ---- فتح نافذة API ----
    openAPIModal() {
        const currentKey = GeminiAPI.getKey();
        document.getElementById('api-key-input').value = currentKey;
        document.getElementById('api-status').textContent = '';
        document.getElementById('api-status').className = 'api-status';
        document.getElementById('api-modal').classList.remove('hidden');
    },

    // ---- حفظ API Key ----
    async saveAPIKey() {
        const key = document.getElementById('api-key-input').value.trim();
        const statusEl = document.getElementById('api-status');

        if (!key) {
            statusEl.textContent = '⚠️ يرجى إدخال API Key';
            statusEl.className = 'api-status error';
            return;
        }

        statusEl.textContent = '⏳ جارٍ التحقق من المفتاح...';
        statusEl.className = 'api-status info';

        // اختبار المفتاح
        const isValid = await GeminiAPI.testKey(key);

        if (isValid) {
            GeminiAPI.setKey(key);
            statusEl.textContent = '✅ تم التحقق من المفتاح وحفظه بنجاح!';
            statusEl.className = 'api-status success';

            // إغلاق النافذة بعد ثانية
            setTimeout(() => {
                document.getElementById('api-modal').classList.add('hidden');
            }, 1500);
        } else {
            statusEl.textContent = '❌ فشل التحقق من المفتاح. تأكد من صحته وحاول مرة أخرى.';
            statusEl.className = 'api-status error';
        }
    },

    // ---- مسح API Key ----
    clearAPIKey() {
        Storage.remove(Storage.KEYS.apiKey);
        document.getElementById('api-key-input').value = '';
        document.getElementById('api-status').textContent = '🗑️ تم مسح المفتاح';
        document.getElementById('api-status').className = 'api-status info';
    },

    // ---- عرض نافذة تأكيد مخصصة ----
    showConfirm(title, message, callback) {
        const dialog = document.getElementById('confirm-dialog');
        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-message').textContent = message;
        dialog.classList.remove('hidden');

        // إزالة المستمعين السابقين
        const cancelBtn = document.getElementById('confirm-cancel');
        const okBtn = document.getElementById('confirm-ok');

        const newCancel = cancelBtn.cloneNode(true);
        const newOk = okBtn.cloneNode(true);
        cancelBtn.parentNode.replaceChild(newCancel, cancelBtn);
        okBtn.parentNode.replaceChild(newOk, okBtn);

        newCancel.addEventListener('click', () => {
            dialog.classList.add('hidden');
            if (callback) callback(false);
        });

        newOk.addEventListener('click', () => {
            dialog.classList.add('hidden');
            if (callback) callback(true);
        });
    }
};

// ---- إضافة أنيميشن shake للخطأ ----
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-8px); }
        40% { transform: translateX(8px); }
        60% { transform: translateX(-4px); }
        80% { transform: translateX(4px); }
    }
`;
document.head.appendChild(shakeStyle);

// ---- بدء التطبيق عند تحميل الصفحة ----
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
