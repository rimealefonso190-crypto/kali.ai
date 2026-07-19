/* ============================================================
   exercises.js - نظام التمارين التلقائية
   ============================================================ */

const Exercises = {
    // ---- عناصر DOM ----
    container: null,
    typeSelect: null,
    difficultySelect: null,
    generateBtn: null,

    // ---- الحالة ----
    currentExercise: null,
    isGenerating: false,

    // ---- تهيئة ----
    init() {
        this.container = document.getElementById('exercise-content');
        this.typeSelect = document.getElementById('exercise-type');
        this.difficultySelect = document.getElementById('exercise-difficulty');
        this.generateBtn = document.getElementById('generate-exercise-btn');

        this.bindEvents();
    },

    // ---- ربط الأحداث ----
    bindEvents() {
        this.generateBtn.addEventListener('click', () => this.generateExercise());
    },

    // ---- توليد تمرين ----
    async generateExercise() {
        if (this.isGenerating) return;

        // التحقق من API Key
        if (!GeminiAPI.hasKey()) {
            document.getElementById('api-modal').classList.remove('hidden');
            return;
        }

        this.isGenerating = true;
        this.showLoading();

        const type = this.typeSelect.value;
        const difficulty = this.difficultySelect.value;
        const user = Storage.getUser();
        const targetLanguage = user ? user.language : 'english';
        const userLevel = user ? user.level : 'beginner';

        try {
            const response = await GeminiAPI.generateExercise(type, difficulty, targetLanguage, userLevel);
            const exercise = this.parseExercise(response);

            if (exercise) {
                this.currentExercise = exercise;
                this.renderExercise(exercise);
            } else {
                this.showError('لم نتمكن من توليد التمرين. حاول مرة أخرى.');
                this.isGenerating = false;
            }
        } catch (error) {
            console.error('Exercise generation error:', error);
            this.showError('حدث خطأ أثناء توليد التمرين. تأكد من اتصالك بالإنترنت وصحة API Key.');
            this.isGenerating = false;
        }
    },

    // ---- تحليل استجابة الـ API لاستخراج التمرين ----
    parseExercise(text) {
        try {
            const match = text.match(/---EXERCISE---([\s\S]*?)---END---/);
            if (!match) return null;

            const content = match[1].trim();
            const lines = content.split('\n').map(l => l.trim()).filter(l => l);

            const question = lines.find(l => l.startsWith('السؤال:'))?.replace('السؤال:', '').trim() || '';
            const optionA = lines.find(l => l.startsWith('أ:'))?.replace('أ:', '').trim() || '';
            const optionB = lines.find(l => l.startsWith('ب:'))?.replace('ب:', '').trim() || '';
            const optionC = lines.find(l => l.startsWith('ج:'))?.replace('ج:', '').trim() || '';
            const optionD = lines.find(l => l.startsWith('د:'))?.replace('د:', '').trim() || '';
            const correct = lines.find(l => l.startsWith('الإجابة الصحيحة:'))?.replace('الإجابة الصحيحة:', '').trim() || '';
            const explanation = lines.find(l => l.startsWith('الشرح:'))?.replace('الشرح:', '').trim() || '';

            return { question, options: { 'أ': optionA, 'ب': optionB, 'ج': optionC, 'د': optionD }, correct, explanation };
        } catch (e) {
            console.error('Parse error:', e);
            return null;
        }
    },

    // ---- عرض التمرين ----
    renderExercise(exercise) {
        this.container.innerHTML = '';
        const div = document.createElement('div');
        div.className = 'generated-exercise';

        div.innerHTML = `
            <h4>📝 تمرين</h4>
            <div class="exercise-question">
                <strong>${exercise.question}</strong>
            </div>
            <div class="exercise-options">
                ${Object.entries(exercise.options).map(([key, value]) => `
                    <div class="exercise-option" data-key="${key}">
                        <span style="font-weight:700; color:var(--primary); min-width:24px;">${key}.</span>
                        <span>${value}</span>
                    </div>
                `).join('')}
            </div>
            <div class="exercise-feedback" style="display:none;"></div>
        `;

        this.container.appendChild(div);

        // ربط أحداث النقر على الخيارات
        div.querySelectorAll('.exercise-option').forEach(option => {
            option.addEventListener('click', () => this.selectOption(option, exercise));
        });

        this.isGenerating = false;
    },

    // ---- اختيار إجابة ----
    selectOption(optionElement, exercise) {
        // منع النقر المتكرر
        if (this.container.querySelector('.exercise-option.correct') ||
            this.container.querySelector('.exercise-option.wrong')) {
            return;
        }

        const selectedKey = optionElement.dataset.key;
        const isCorrect = selectedKey === exercise.correct;
        const feedback = this.container.querySelector('.exercise-feedback');

        // تمييز الخيارات
        const allOptions = this.container.querySelectorAll('.exercise-option');
        allOptions.forEach(opt => {
            opt.style.pointerEvents = 'none';
            if (opt.dataset.key === exercise.correct) {
                opt.classList.add('correct');
            }
        });

        if (isCorrect) {
            optionElement.classList.add('correct');
            feedback.className = 'exercise-feedback correct';
            feedback.innerHTML = `✅ <strong>إجابة صحيحة!</strong><br>${exercise.explanation}`;
            feedback.style.display = 'block';

            // مكافآت
            Gamification.rewardExercise();
            Gamification.rewardExerciseCorrect();
            Achievements.checkAll();
        } else {
            optionElement.classList.add('wrong');
            feedback.className = 'exercise-feedback wrong';
            feedback.innerHTML = `❌ <strong>إجابة خاطئة</strong><br>الإجابة الصحيحة هي <strong>${exercise.correct}</strong>.<br>${exercise.explanation}`;
            feedback.style.display = 'block';

            // مكافأة أقل للمحاولة
            Gamification.rewardExercise();
        }

        this.container.scrollIntoView({ behavior: 'smooth' });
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
                <p>جارٍ توليد التمرين...</p>
            </div>
        `;
    },

    // ---- عرض خطأ ----
    showError(message) {
        this.container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle" style="color: var(--danger);"></i>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="Exercises.generateExercise()">
                    <i class="fas fa-redo"></i> حاول مرة أخرى
                </button>
            </div>
        `;
        this.isGenerating = false;
    }
};
