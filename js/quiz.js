/* ============================================================
   quiz.js - نظام الاختبارات
   ============================================================ */

const Quiz = {
    // ---- عناصر DOM ----
    container: null,
    typeSelect: null,
    startBtn: null,

    // ---- الحالة ----
    questions: [],
    currentQuestionIndex: 0,
    score: 0,
    isActive: false,
    isGenerating: false,

    // ---- تهيئة ----
    init() {
        this.container = document.getElementById('quiz-content');
        this.typeSelect = document.getElementById('quiz-type');
        this.startBtn = document.getElementById('start-quiz-btn');

        this.bindEvents();
    },

    // ---- ربط الأحداث ----
    bindEvents() {
        this.startBtn.addEventListener('click', () => this.startQuiz());
    },

    // ---- بدء الاختبار ----
    async startQuiz() {
        if (this.isGenerating) return;

        // التحقق من API Key
        if (!GeminiAPI.hasKey()) {
            document.getElementById('api-modal').classList.remove('hidden');
            return;
        }

        this.isGenerating = true;
        this.showLoading();

        const type = this.typeSelect.value;
        const user = Storage.getUser();
        const targetLanguage = user ? user.language : 'english';
        const userLevel = user ? user.level : 'beginner';

        try {
            const response = await GeminiAPI.generateQuiz(type, targetLanguage, userLevel, 5);
            this.questions = this.parseQuiz(response);

            if (this.questions.length > 0) {
                this.isActive = true;
                this.currentQuestionIndex = 0;
                this.score = 0;
                this.renderQuestion();
            } else {
                this.showError('لم نتمكن من توليد الاختبار. حاول مرة أخرى.');
                this.isGenerating = false;
            }
        } catch (error) {
            console.error('Quiz generation error:', error);
            this.showError('حدث خطأ أثناء توليد الاختبار.');
            this.isGenerating = false;
        }
    },

    // ---- تحليل استجابة الـ API لاستخراج الأسئلة ----
    parseQuiz(text) {
        const questions = [];
        const regex = /---Q---([\s\S]*?)---ENDQ---/g;
        let match;

        while ((match = regex.exec(text)) !== null) {
            const content = match[1].trim();
            const lines = content.split('\n').map(l => l.trim()).filter(l => l);

            const question = lines.find(l => l.startsWith('س:'))?.replace('س:', '').trim() || '';
            const optionA = lines.find(l => l.startsWith('أ:'))?.replace('أ:', '').trim() || '';
            const optionB = lines.find(l => l.startsWith('ب:'))?.replace('ب:', '').trim() || '';
            const optionC = lines.find(l => l.startsWith('ج:'))?.replace('ج:', '').trim() || '';
            const optionD = lines.find(l => l.startsWith('د:'))?.replace('د:', '').trim() || '';
            const correct = lines.find(l => l.startsWith('جواب:'))?.replace('جواب:', '').trim() || '';
            const explanation = lines.find(l => l.startsWith('شرح:'))?.replace('شرح:', '').trim() || '';

            if (question && correct) {
                questions.push({
                    question,
                    options: { 'أ': optionA, 'ب': optionB, 'ج': optionC, 'د': optionD },
                    correct,
                    explanation
                });
            }
        }

        return questions;
    },

    // ---- عرض السؤال الحالي ----
    renderQuestion() {
        if (!this.isActive || this.currentQuestionIndex >= this.questions.length) {
            this.showResults();
            return;
        }

        const question = this.questions[this.currentQuestionIndex];
        const progress = ((this.currentQuestionIndex + 1) / this.questions.length) * 100;

        this.container.innerHTML = `
            <div class="generated-exercise">
                <div class="quiz-progress">
                    <div class="quiz-progress-bar">
                        <div class="quiz-progress-fill" style="width: ${progress}%"></div>
                    </div>
                    <span class="quiz-progress-text">${this.currentQuestionIndex + 1} / ${this.questions.length}</span>
                </div>

                <h4>📝 السؤال ${this.currentQuestionIndex + 1}</h4>
                <div class="exercise-question">
                    <strong>${question.question}</strong>
                </div>
                <div class="exercise-options">
                    ${Object.entries(question.options).map(([key, value]) => `
                        <div class="exercise-option" data-key="${key}">
                            <span style="font-weight:700; color:var(--primary); min-width:24px;">${key}.</span>
                            <span>${value}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="exercise-feedback" style="display:none;"></div>
                <div style="margin-top: 16px; text-align: left;">
                    <button id="quiz-next-btn" class="btn btn-primary hidden">
                        <i class="fas fa-arrow-left"></i> التالي
                    </button>
                </div>
            </div>
        `;

        // ربط الأحداث
        this.container.querySelectorAll('.exercise-option').forEach(option => {
            option.addEventListener('click', () => this.selectOption(option, question));
        });

        document.getElementById('quiz-next-btn').addEventListener('click', () => {
            this.currentQuestionIndex++;
            this.renderQuestion();
        });

        this.isGenerating = false;
    },

    // ---- اختيار إجابة في الاختبار ----
    selectOption(optionElement, question) {
        // منع النقر المتكرر
        if (this.container.querySelector('.exercise-option.correct') ||
            this.container.querySelector('.exercise-option.wrong')) {
            return;
        }

        const selectedKey = optionElement.dataset.key;
        const isCorrect = selectedKey === question.correct;
        const feedback = this.container.querySelector('.exercise-feedback');
        const nextBtn = document.getElementById('quiz-next-btn');

        // تمييز الخيارات
        const allOptions = this.container.querySelectorAll('.exercise-option');
        allOptions.forEach(opt => {
            opt.style.pointerEvents = 'none';
            if (opt.dataset.key === question.correct) {
                opt.classList.add('correct');
            }
        });

        if (isCorrect) {
            this.score++;
            optionElement.classList.add('correct');
            feedback.className = 'exercise-feedback correct';
            feedback.innerHTML = `✅ <strong>إجابة صحيحة!</strong><br>${question.explanation}`;
            feedback.style.display = 'block';
            Gamification.rewardQuizCorrect();
        } else {
            optionElement.classList.add('wrong');
            feedback.className = 'exercise-feedback wrong';
            feedback.innerHTML = `❌ <strong>إجابة خاطئة</strong><br>الإجابة الصحيحة: <strong>${question.correct}</strong><br>${question.explanation}`;
            feedback.style.display = 'block';
        }

        nextBtn.classList.remove('hidden');
        nextBtn.focus();
    },

    // ---- عرض النتائج ----
    showResults() {
        this.isActive = false;
        const total = this.questions.length;
        const percentage = Math.round((this.score / total) * 100);
        const isPerfect = percentage === 100;

        // مكافآت
        Gamification.rewardQuiz();

        if (isPerfect) {
            const stats = Storage.getStats();
            stats.perfectQuiz = true;
            Storage.saveStats(stats);
        }

        Achievements.checkAll();

        // عرض النتيجة
        this.container.innerHTML = `
            <div class="quiz-score-display">
                <div class="score-circle">
                    <span class="score-number">${this.score}/${total}</span>
                    <span class="score-label">${percentage}%</span>
                </div>
                <h3>${isPerfect ? '🎉 ممتاز! درجة كاملة!' :
                    percentage >= 80 ? '👏 أحسنت! نتيجة رائعة!' :
                    percentage >= 50 ? '👍 جيد! واصل التقدم!' :
                    '💪 لا بأس! حاول مرة أخرى وستتحسن!'}</h3>
                <p style="color: var(--text-secondary); margin: 8px 0 20px;">
                    أجبت على ${this.score} من ${total} إجابات صحيحة
                </p>
                <div style="display:flex; gap:12px; justify-content:center;">
                    <button class="btn btn-primary" onclick="Quiz.startQuiz()">
                        <i class="fas fa-redo"></i> اختبار جديد
                    </button>
                    <button class="btn btn-outline" onclick="Quiz.resetQuiz()">
                        <i class="fas fa-home"></i> رجوع
                    </button>
                </div>
            </div>
        `;
    },

    // ---- إعادة تعيين الاختبار ----
    resetQuiz() {
        this.isActive = false;
        this.questions = [];
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.isGenerating = false;

        this.container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-question-circle"></i>
                <p>اختر نوع الاختبار واضغط على "بدء الاختبار"</p>
                <button id="start-quiz-btn" class="btn btn-primary">
                    <i class="fas fa-play"></i> بدء الاختبار
                </button>
            </div>
        `;

        // إعادة ربط الزر
        document.getElementById('start-quiz-btn').addEventListener('click', () => this.startQuiz());
    },

    // ---- عرض حالة التحميل ----
    showLoading() {
        this.container.innerHTML = `
            <div class="empty-state">
                <div class="typing-indicator" style="display:flex; gap:6px;">
                    <span class="dot"></span>
                    <span class="dot"></span>
                    <span class="dot"></span>
                </div>
                <p>جارٍ توليد أسئلة الاختبار...</p>
            </div>
        `;
    },

    // ---- عرض خطأ ----
    showError(message) {
        this.container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle" style="color: var(--danger);"></i>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="Quiz.startQuiz()">
                    <i class="fas fa-redo"></i> حاول مرة أخرى
                </button>
            </div>
        `;
        this.isGenerating = false;
    }
};
