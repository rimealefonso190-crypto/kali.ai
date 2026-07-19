/* ============================================================
   navigation.js - التنقل بين صفحات التطبيق
   ============================================================ */

const Navigation = {
    // ---- الحالة ----
    currentPage: 'chat',

    // ---- عناوين الصفحات ----
    pageTitles: {
        chat: 'الدردشة',
        exercises: 'التمارين',
        quiz: 'اختبار',
        correction: 'تصحيح الأخطاء',
        progress: 'الإحصائيات',
        achievements: 'الإنجازات'
    },

    // ---- تهيئة ----
    init() {
        this.bindEvents();
        this.navigateTo('chat'); // الصفحة الافتراضية
    },

    // ---- ربط الأحداث ----
    bindEvents() {
        // روابط الشريط الجانبي
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                this.navigateTo(page);
            });
        });

        // زر القائمة في الهاتف
        document.getElementById('mobile-menu-btn').addEventListener('click', () => {
            document.getElementById('sidebar').classList.add('open');
        });

        // زر إغلاق الشريط الجانبي
        document.getElementById('sidebar-toggle').addEventListener('click', () => {
            document.getElementById('sidebar').classList.remove('open');
        });

        // النقر خارج الشريط الجانبي للإغلاق (في الهاتف)
        document.getElementById('app-screen').addEventListener('click', (e) => {
            const sidebar = document.getElementById('sidebar');
            if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target.closest('#mobile-menu-btn') === null) {
                sidebar.classList.remove('open');
            }
        });
    },

    // ---- التنقل إلى صفحة ----
    navigateTo(page) {
        // تحديث الروابط النشطة
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });

        // تحديث الصفحات
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        const pageElement = document.getElementById(`${page}-page`);
        if (pageElement) {
            pageElement.classList.add('active');
        }

        // تحديث العنوان
        document.getElementById('page-title').textContent = this.pageTitles[page] || page;

        // إغلاق الشريط الجانبي في الهاتف
        document.getElementById('sidebar').classList.remove('open');

        // تحديث المحتوى حسب الصفحة
        this.currentPage = page;
        this.onPageChange(page);
    },

    // ---- عند تغيير الصفحة ----
    onPageChange(page) {
        switch (page) {
            case 'progress':
                Progress.update();
                break;
            case 'achievements':
                Achievements.renderAll();
                break;
            case 'chat':
                // تمرير الدردشة للأسفل
                setTimeout(() => {
                    const messages = document.getElementById('chat-messages');
                    if (messages) messages.scrollTop = messages.scrollHeight;
                }, 100);
                break;
        }
    }
};
