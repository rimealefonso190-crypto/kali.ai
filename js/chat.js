/* ============================================================
   chat.js - نظام الدردشة مع الذكاء الاصطناعي
   ============================================================ */

const Chat = {
    // ---- عناصر DOM ----
    messagesContainer: null,
    chatInput: null,
    sendBtn: null,
    typingIndicator: null,

    // ---- الحالة ----
    chatHistory: [],
    isProcessing: false,

    // ---- تهيئة الدردشة ----
    init() {
        this.messagesContainer = document.getElementById('chat-messages');
        this.chatInput = document.getElementById('chat-input');
        this.sendBtn = document.getElementById('send-btn');
        this.typingIndicator = document.getElementById('typing-indicator');

        // تحميل سجل الدردشة
        this.chatHistory = Storage.getChatHistory();
        this.renderHistory();

        // ربط الأحداث
        this.bindEvents();
    },

    // ---- ربط الأحداث ----
    bindEvents() {
        // زر الإرسال
        this.sendBtn.addEventListener('click', () => this.sendMessage());

        // الضغط على Enter للإرسال (Shift+Enter لسطر جديد)
        this.chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // ضبط ارتفاع حقل الإدخال تلقائياً
        this.chatInput.addEventListener('input', () => {
            this.chatInput.style.height = 'auto';
            this.chatInput.style.height = Math.min(this.chatInput.scrollHeight, 120) + 'px';
        });

        // أزرار الإجراءات السريعة
        document.querySelectorAll('.quick-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const prompt = btn.dataset.prompt;
                this.chatInput.value = prompt;
                this.sendMessage();
            });
        });

        // زر التسجيل الصوتي (للزينة حالياً)
        document.getElementById('voice-btn').addEventListener('click', () => {
            this.showVoiceNotSupported();
        });
    },

    // ---- إرسال رسالة ----
    async sendMessage() {
        const message = this.chatInput.value.trim();
        if (!message || this.isProcessing) return;

        // التحقق من API Key
        if (!GeminiAPI.hasKey()) {
            this.showAPIKeyPrompt();
            return;
        }

        // مسح حقل الإدخال
        this.chatInput.value = '';
        this.chatInput.style.height = 'auto';

        // إزالة رسالة الترحيب إذا كانت موجودة
        const welcome = this.messagesContainer.querySelector('.chat-welcome');
        if (welcome) welcome.remove();

        // عرض رسالة المستخدم
        this.addMessage('user', message);
        this.chatHistory.push({ role: 'user', content: message, time: new Date().toISOString() });

        // مكافأة XP
        const currentUser = Storage.getUser();
        const stats = Storage.getStats();
        stats.messagesSent++;
        Storage.saveStats(stats);
        Gamification.rewardMessage();
        Achievements.checkAll();

        // إظهار مؤشر الكتابة
        this.showTyping(true);
        this.isProcessing = true;

        try {
            // إرسال إلى API
            const response = await GeminiAPI.sendMessage(message, this.chatHistory);

            // عرض رد البوت
            this.addMessage('bot', response);
            this.chatHistory.push({ role: 'bot', content: response, time: new Date().toISOString() });

            // حفظ السجل
            Storage.saveChatHistory(this.chatHistory);
            Gamification.trackDailyActivity();

        } catch (error) {
            let errorMsg = 'عذراً، حدث خطأ غير متوقع. حاول مرة أخرى.';

            if (error.message === 'missing_api_key' || error.message === 'invalid_api_key') {
                errorMsg = '⚠️ يرجى إدخال Google AI API Key صحيح من خلال أيقونة المفتاح 🔑 في الأسفل.';
                this.showAPIKeyPrompt();
            } else if (error.message === 'rate_limit') {
                errorMsg = '⏳ تم تجاوز الحد المسموح من الطلبات. انتظر قليلاً ثم حاول مرة أخرى.';
            } else if (error.message === 'network_error') {
                errorMsg = '🌐 خطأ في الاتصال بالشبكة. تحقق من اتصالك بالإنترنت.';
            }

            this.addMessage('bot', errorMsg);
            this.chatHistory.push({ role: 'bot', content: errorMsg, time: new Date().toISOString() });
        } finally {
            this.showTyping(false);
            this.isProcessing = false;
            this.chatInput.focus();
        }
    },

    // ---- إضافة رسالة إلى واجهة الدردشة ----
    addMessage(role, content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${role}`;

        const time = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });

        // تحويل Markdown بسيط إلى HTML
        const formattedContent = this.formatMessage(content);

        if (role === 'user') {
            const user = Storage.getUser();
            const initial = user ? user.name.charAt(0).toUpperCase() : 'U';
            messageDiv.innerHTML = `
                <div class="message-avatar">${initial}</div>
                <div>
                    <div class="message-bubble">${formattedContent}</div>
                    <div class="message-time">${time}</div>
                </div>
            `;
        } else {
            messageDiv.innerHTML = `
                <div class="message-avatar">🤖</div>
                <div>
                    <div class="message-bubble">${formattedContent}</div>
                    <div class="message-time">${time}</div>
                </div>
            `;
        }

        this.messagesContainer.appendChild(messageDiv);

        // التمرير إلى الأسفل
        this.scrollToBottom();
    },

    // ---- عرض سجل الدردشة السابق ----
    renderHistory() {
        // مسح الرسائل القديمة ما عدا الترحيب
        const welcome = this.messagesContainer.querySelector('.chat-welcome');
        this.messagesContainer.innerHTML = '';
        if (welcome && this.chatHistory.length === 0) {
            this.messagesContainer.appendChild(welcome);
        }

        // عرض آخر 20 رسالة
        const recent = this.chatHistory.slice(-20);
        for (const msg of recent) {
            this.addMessage(msg.role, msg.content);
        }

        if (this.chatHistory.length === 0) {
            this.messagesContainer.innerHTML = '';
            const welcomeDiv = document.createElement('div');
            welcomeDiv.className = 'chat-welcome';
            welcomeDiv.innerHTML = `
                <i class="fas fa-robot"></i>
                <h3>مرحباً بك في LinguaAI! 👋</h3>
                <p>أنا مساعدك الذكي لتعلم اللغات. يمكنك سؤالي عن أي شيء يتعلق بتعلم اللغة!</p>
                <div class="quick-actions">
                    <button class="quick-action" data-prompt="كيف أقول 'صباح الخير' بالإنجليزية؟">🗣️ تعلم عبارات</button>
                    <button class="quick-action" data-prompt="اشرح لي قاعدة الأزمنة في اللغة الإنجليزية">📚 شرح القواعد</button>
                    <button class="quick-action" data-prompt="صحح لي هذه الجملة: I go to school yesterday">✍️ تصحيح جملة</button>
                    <button class="quick-action" data-prompt="أعطني 5 كلمات إنجليزية مهمة للمبتدئين">📝 كلمات جديدة</button>
                </div>
            `;
            this.messagesContainer.appendChild(welcomeDiv);

            // إعادة ربط أزرار الإجراءات السريعة
            document.querySelectorAll('.quick-action').forEach(btn => {
                btn.addEventListener('click', () => {
                    const prompt = btn.dataset.prompt;
                    this.chatInput.value = prompt;
                    this.sendMessage();
                });
            });
        }
    },

    // ---- تنسيق الرسالة (Markdown بسيط → HTML) ----
    formatMessage(text) {
        // تهريب HTML
        let escaped = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        // **غامق**
        escaped = escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

        // *مائل*
        escaped = escaped.replace(/\*(.+?)\*/g, '<em>$1</em>');

        // ```كود```
        escaped = escaped.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

        // `كود مضمن`
        escaped = escaped.replace(/`(.+?)`/g, '<code>$1</code>');

        // روابط
        escaped = escaped.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

        // أسطر جديدة
        escaped = escaped.replace(/\n/g, '<br>');

        return escaped;
    },

    // ---- إظهار/إخفاء مؤشر الكتابة ----
    showTyping(show) {
        if (show) {
            this.typingIndicator.classList.remove('hidden');
        } else {
            this.typingIndicator.classList.add('hidden');
        }
    },

    // ---- التمرير إلى أسفل الدردشة ----
    scrollToBottom() {
        setTimeout(() => {
            this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
        }, 100);
    },

    // ---- عرض رسالة API Key مفقود ----
    showAPIKeyPrompt() {
        const apiModal = document.getElementById('api-modal');
        apiModal.classList.remove('hidden');
    },

    // ---- عرض رسالة التسجيل الصوتي ----
    showVoiceNotSupported() {
        // يمكن تطوير هذه الميزة لاحقاً باستخدام Web Speech API
        const toast = document.getElementById('achievement-toast');
        document.getElementById('toast-title').textContent = '🎤 ميزة قادمة';
        document.getElementById('toast-message').textContent = 'التسجيل الصوتي سيكون متاحاً قريباً!';
        toast.classList.remove('hidden');
        toast.style.animation = 'none';
        toast.offsetHeight;
        toast.style.animation = 'toastIn 0.4s ease, toastOut 0.4s ease 3s forwards';
        setTimeout(() => toast.classList.add('hidden'), 3400);
    }
};
