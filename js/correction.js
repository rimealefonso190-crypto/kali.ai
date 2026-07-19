/* ============================================================
   correction.js - نظام تصحيح الأخطاء اللغوية
   ============================================================ */

const Correction = {
    // ---- عناصر DOM ----
    input: null,
    btn: null,
    resultContainer: null,

    // ---- الحالة ----
    isProcessing: false,

    // ---- تهيئة ----
    init() {
        this.input = document.getElementById('correction-input');
        this.btn = document.getElementById('correct-btn');
        this.resultContainer = document.getElementById('correction-result');

        this.bindEvents();
    },

    // ---- ربط الأحداث ----
    bindEvents() {
        this.btn.addEventListener('click', () => this.correctText());

        // اختصار Ctrl+Enter للإرسال
        this.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                this.correctText();
            }
        });
    },

    // ---- تصحيح النص ----
    async correctText() {
        const text = this.input.value.trim();
        if (!text || this.isProcessing) return;

        // التحقق من API Key
        if (!GeminiAPI.hasKey()) {
            document.getElementById('api-modal').classList.remove('hidden');
            return;
        }

        this.isProcessing = true;
        this.showLoading();

        const user = Storage.getUser();
        const targetLanguage = user ? user.language : 'english';

        try {
            const response = await GeminiAPI.correctText(text, targetLanguage);
            this.displayResult(response);

            // مكافآت
            Gamification.rewardCorrection();
            Achievements.checkAll();

        } catch (error) {
            console.error('Correction error:', error);
            this.showError('حدث خطأ أثناء التصحيح. حاول مرة أخرى.');
        } finally {
            this.isProcessing = false;
        }
    },

    // ---- عرض نتيجة التصحيح ----
    displayResult(response) {
        // تحليل الرد
        const correctionMatch = response.match(/---CORRECTION---([\s\S]*?)---END---/);

        if (correctionMatch) {
            const content = correctionMatch[1].trim();
            const correctedText = content.match(/النص المصحح:\s*(.+)/)?.[1] || '';
            const errorsSection = content.split(/الأخطاء:/)[1] || '';

            // تحليل الأخطاء
            const errors = errorsSection
                .split('\n')
                .filter(line => line.trim().match(/^\d+\./))
                .map(line => {
                    const match = line.match(/\d+\.\s*"(.+?)"\s*➜\s*"(.+?)"\s*-\s*(.+)/);
                    if (match) {
                        return {
                            original: match[1],
                            corrected: match[2],
                            explanation: match[3]
                        };
                    }
                    return null;
                })
                .filter(Boolean);

            let html = '';

            if (correctedText) {
                html += `
                    <div style="margin-bottom: 20px;">
                        <h4 style="color: var(--success); margin-bottom: 8px;">✅ النص بعد التصحيح:</h4>
                        <div style="background: var(--success-light); padding: 16px; border-radius: var(--radius-md); font-size: var(--font-size-lg); font-weight: 500;">
                            ${this.escapeHtml(correctedText)}
                        </div>
                    </div>
                `;
            }

            if (errors.length > 0) {
                html += `<h4 style="margin-bottom: 12px;">📋 الأخطاء وتصحيحها:</h4>`;
                errors.forEach((err, index) => {
                    html += `
                        <div class="correction-item" style="background: var(--bg);">
                            <div>
                                <span class="original">${this.escapeHtml(err.original)}</span>
                                <span> ➜ </span>
                                <span class="corrected">${this.escapeHtml(err.corrected)}</span>
                            </div>
                            <div class="explanation">💡 ${this.escapeHtml(err.explanation)}</div>
                        </div>
                    `;
                });
            }

            this.resultContainer.innerHTML = html || `<div class="empty-state"><i class="fas fa-check-circle" style="color:var(--success);"></i><p>${this.escapeHtml(response)}</p></div>`;
        } else {
            // عرض الرد كما هو
            const isCorrect = response.includes('صحيح') || response.includes('👏');
            this.resultContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas ${isCorrect ? 'fa-check-circle' : 'fa-info-circle'}" style="color: ${isCorrect ? 'var(--success)' : 'var(--info)'};"></i>
                    <p>${this.formatText(response)}</p>
                </div>
            `;
        }
    },

    // ---- عرض حالة التحميل ----
    showLoading() {
        this.resultContainer.innerHTML = `
            <div class="empty-state">
                <div class="typing-indicator" style="display:flex; gap:6px;">
                    <span class="dot"></span>
                    <span class="dot"></span>
                    <span class="dot"></span>
                </div>
                <p>جارٍ تصحيح النص...</p>
            </div>
        `;
    },

    // ---- عرض خطأ ----
    showError(message) {
        this.resultContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle" style="color: var(--danger);"></i>
                <p>${message}</p>
            </div>
        `;
    },

    // ---- تهريب HTML ----
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    // ---- تنسيق النص ----
    formatText(text) {
        return text.replace(/\n/g, '<br>');
    }
};
