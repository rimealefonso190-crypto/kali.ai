/* ============================================================
   auth.js - نظام المصادقة وإدارة المستخدمين
   يدير: تسجيل الدخول، إنشاء الحساب، تسجيل الخروج
   ============================================================ */

const Auth = {
    // ---- المتغيرات ----
    currentUser: null,
    isLoggedIn: false,

    // ---- تهيئة نظام المصادقة ----
    init() {
        this.currentUser = Storage.getUser();
        this.isLoggedIn = !!this.currentUser;

        if (this.isLoggedIn) {
            this.showApp();
        } else {
            this.showAuth();
        }

        this.bindEvents();
    },

    // ---- ربط الأحداث ----
    bindEvents() {
        // تبويبات تسجيل الدخول / التسجيل
        document.querySelectorAll('.auth-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // نموذج تسجيل الدخول
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.login();
        });

        // نموذج التسجيل
        document.getElementById('register-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.register();
        });

        // أزرار إظهار/إخفاء كلمة المرور
        document.querySelectorAll('.toggle-password').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const wrapper = e.target.closest('.password-wrapper');
                const input = wrapper.querySelector('input');
                const icon = wrapper.querySelector('i');
                if (input.type === 'password') {
                    input.type = 'text';
                    icon.classList.replace('fa-eye', 'fa-eye-slash');
                } else {
                    input.type = 'password';
                    icon.classList.replace('fa-eye-slash', 'fa-eye');
                }
            });
        });

        // زر تسجيل الخروج
        document.getElementById('logout-btn').addEventListener('click', () => this.logout());
    },

    // ---- تبديل التبويب ----
    switchTab(tabName) {
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));

        document.querySelector(`.auth-tab[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}-form`).classList.add('active');
    },

    // ---- تسجيل الدخول ----
    login() {
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        if (!email || !password) {
            this.showError('يرجى ملء جميع الحقول');
            return;
        }

        // استرجاع المستخدمين المسجلين
        const users = this.getAllUsers();
        const user = users.find(u => u.email === email);

        if (!user) {
            this.showError('البريد الإلكتروني غير مسجل');
            return;
        }

        // تشفير بسيط لكلمة المرور (base64)
        if (user.password !== btoa(password)) {
            this.showError('كلمة المرور غير صحيحة');
            return;
        }

        // إزالة كلمة المرور من البيانات المخزنة في الجلسة
        const { password: _, ...safeUser } = user;
        this.currentUser = safeUser;
        this.isLoggedIn = true;
        Storage.saveUser(safeUser);

        this.showApp();
    },

    // ---- إنشاء حساب جديد ----
    register() {
        const name = document.getElementById('register-name').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const password = document.getElementById('register-password').value;
        const language = document.getElementById('register-language').value;
        const level = document.getElementById('register-level').value;

        // التحقق من الحقول
        if (!name || !email || !password || !language || !level) {
            this.showError('يرجى ملء جميع الحقول');
            return;
        }

        if (password.length < 6) {
            this.showError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
            return;
        }

        // التحقق من عدم وجود المستخدم
        const users = this.getAllUsers();
        if (users.find(u => u.email === email)) {
            this.showError('البريد الإلكتروني مسجل مسبقاً');
            return;
        }

        // إنشاء المستخدم الجديد
        const newUser = {
            id: 'user_' + Date.now(),
            name,
            email,
            password: btoa(password), // تشفير بسيط
            language,
            level,
            createdAt: new Date().toISOString()
        };

        // حفظ المستخدم
        users.push(newUser);
        localStorage.setItem('linguaai_users', JSON.stringify(users));

        // تسجيل الدخول مباشرة
        const { password: _, ...safeUser } = newUser;
        this.currentUser = safeUser;
        this.isLoggedIn = true;
        Storage.saveUser(safeUser);

        // تهيئة الإحصائيات الافتراضية
        Storage.saveStats({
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

        this.showApp();
    },

    // ---- تسجيل الخروج ----
    logout() {
        // استخدام نافذة التأكيد المخصصة
        App.showConfirm('تسجيل الخروج', 'هل أنت متأكد من تسجيل الخروج؟', (confirmed) => {
            if (confirmed) {
                this.currentUser = null;
                this.isLoggedIn = false;
                Storage.remove('linguaai_user');
                this.showAuth();
            }
        });
    },

    // ---- جلب جميع المستخدمين ----
    getAllUsers() {
        try {
            const data = localStorage.getItem('linguaai_users');
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    },

    // ---- عرض شاشة المصادقة ----
    showAuth() {
        document.getElementById('splash-screen').classList.add('hidden');
        document.getElementById('app-screen').classList.add('hidden');
        document.getElementById('auth-screen').classList.remove('hidden');

        // مسح الحقول
        document.getElementById('login-email').value = '';
        document.getElementById('login-password').value = '';
        document.getElementById('register-name').value = '';
        document.getElementById('register-email').value = '';
        document.getElementById('register-password').value = '';
    },

    // ---- عرض التطبيق ----
    showApp() {
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('app-screen').classList.remove('hidden');

        // تحديث معلومات المستخدم في الواجهة
        this.updateUI();

        // إخفاء شاشة البداية بعد تحميل التطبيق
        setTimeout(() => {
            document.getElementById('splash-screen').classList.add('fade-out');
            setTimeout(() => {
                document.getElementById('splash-screen').classList.add('hidden');
            }, 500);
        }, 800);
    },

    // ---- تحديث واجهة المستخدم ----
    updateUI() {
        if (!this.currentUser) return;

        // الاسم في الشريط الجانبي
        document.getElementById('sidebar-username').textContent = this.currentUser.name;

        // الحرف الأول للأفاتار
        const firstChar = this.currentUser.name.charAt(0).toUpperCase();
        document.getElementById('user-avatar').textContent = firstChar;

        // تحديث الإحصائيات في الواجهة
        const stats = Storage.getStats();
        document.getElementById('level-badge').textContent = `Lv. ${stats.level}`;
        document.getElementById('sidebar-level').textContent = `Lv. ${stats.level}`;
        document.getElementById('streak-count').textContent = stats.streak;

        // تحديث شريط XP
        const xpForLevel = getXPForLevel(stats.level);
        const percentage = Math.min((stats.xp / xpForLevel) * 100, 100);
        document.getElementById('xp-bar').style.width = percentage + '%';
        document.getElementById('xp-text').textContent = `${stats.xp} / ${xpForLevel} XP`;

        // تطبيق الوضع الليلي
        const settings = Storage.getSettings();
        if (settings.darkMode) {
            document.documentElement.setAttribute('data-theme', 'dark');
            document.getElementById('dark-mode-toggle').innerHTML = '<i class="fas fa-sun"></i>';
        }
    },

    // ---- عرض رسالة خطأ ----
    showError(message) {
        // إنشاء عنصر مؤقت للخطأ
        const existingError = document.querySelector('.auth-error');
        if (existingError) existingError.remove();

        const errorEl = document.createElement('div');
        errorEl.className = 'auth-error';
        errorEl.style.cssText = `
            background: var(--danger-light);
            color: var(--danger);
            padding: 12px 16px;
            border-radius: var(--radius-md);
            margin-bottom: 16px;
            font-size: var(--font-size-sm);
            text-align: center;
            animation: shake 0.5s ease;
        `;
        errorEl.textContent = message;

        const activeForm = document.querySelector('.auth-form.active');
        activeForm.insertBefore(errorEl, activeForm.firstChild);

        setTimeout(() => errorEl.remove(), 4000);
    }
};
