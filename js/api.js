/* ============================================================
   api.js - التواصل مع Google AI API (Gemini)
   ============================================================ */

const GeminiAPI = {
    // ---- الحصول على API Key ----
    getKey() {
        return Storage.getAPIKey();
    },

    // ---- تعيين API Key ----
    setKey(key) {
        Storage.saveAPIKey(key.trim());
    },

    // ---- التحقق من وجود API Key ----
    hasKey() {
        const key = this.getKey();
        return key && key.length > 0;
    },

    // ---- بناء عنوان URL للطلب ----
    buildUrl() {
        const key = this.getKey();
        const model = API_CONFIG.model;
        return `${API_CONFIG.baseUrl}${model}:generateContent?key=${key}`;
    },

    // ---- إرسال رسالة إلى Gemini ----
    async sendMessage(userMessage, chatHistory = []) {
        if (!this.hasKey()) {
            throw new Error('missing_api_key');
        }

        // بناء محتوى المحادثة
        const contents = this.buildContents(userMessage, chatHistory);

        const requestBody = {
            contents: contents,
            generationConfig: {
                temperature: API_CONFIG.temperature,
                maxOutputTokens: API_CONFIG.maxOutputTokens,
                topP: 0.95,
                topK: 40
            },
            systemInstruction: {
                parts: [{ text: API_CONFIG.systemInstruction }]
            }
        };

        try {
            const response = await fetch(this.buildUrl(), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                const errorMessage = errorData.error?.message || `HTTP ${response.status}`;

                if (response.status === 400 && errorMessage.includes('API key')) {
                    throw new Error('invalid_api_key');
                }
                if (response.status === 429) {
                    throw new Error('rate_limit');
                }
                throw new Error(errorMessage);
            }

            const data = await response.json();

            // استخراج النص من الرد
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) {
                throw new Error('no_response_text');
            }

            return text;
        } catch (error) {
            if (error.message === 'missing_api_key' ||
                error.message === 'invalid_api_key' ||
                error.message === 'rate_limit' ||
                error.message === 'no_response_text') {
                throw error;
            }
            // خطأ في الشبكة
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                throw new Error('network_error');
            }
            throw error;
        }
    },

    // ---- بناء محتوى المحادثة للـ API ----
    buildContents(userMessage, chatHistory) {
        const contents = [];

        // إضافة تاريخ المحادثة (آخر 10 رسائل للسياق)
        const recentHistory = chatHistory.slice(-10);
        for (const msg of recentHistory) {
            if (msg.role === 'user') {
                contents.push({
                    role: 'user',
                    parts: [{ text: msg.content }]
                });
            } else if (msg.role === 'bot') {
                contents.push({
                    role: 'model',
                    parts: [{ text: msg.content }]
                });
            }
        }

        // إضافة رسالة المستخدم الحالية
        contents.push({
            role: 'user',
            parts: [{ text: userMessage }]
        });

        return contents;
    },

    // ---- طلب توليد تمرين ----
    async generateExercise(type, difficulty, targetLanguage, userLevel) {
        const prompt = `قم بإنشاء تمرين ${type === 'vocabulary' ? 'كلمات' :
            type === 'grammar' ? 'قواعد' :
            type === 'reading' ? 'قراءة' :
            type === 'writing' ? 'كتابة' : 'استماع'}
        بمستوى ${difficulty === 'easy' ? 'سهل' :
            difficulty === 'medium' ? 'متوسط' : 'صعب'}
        لتعلم اللغة ${targetLanguage === 'english' ? 'الإنجليزية' :
            targetLanguage === 'french' ? 'الفرنسية' : 'العربية'}
        (المستخدم مستواه: ${userLevel === 'beginner' ? 'مبتدئ' :
            userLevel === 'intermediate' ? 'متوسط' : 'متقدم'}).

        استخدم التنسيق التالي بالضبط:
        ---EXERCISE---
        السؤال: [نص السؤال]
        أ: [الخيار الأول]
        ب: [الخيار الثاني]
        ج: [الخيار الثالث]
        د: [الخيار الرابع]
        الإجابة الصحيحة: [أ أو ب أو ج أو د]
        الشرح: [شرح الإجابة]
        ---END---`;

        return await this.sendMessage(prompt, []);
    },

    // ---- طلب توليد اختبار ----
    async generateQuiz(type, targetLanguage, userLevel, questionCount = 5) {
        const prompt = `قم بإنشاء اختبار ${type === 'vocabulary' ? 'كلمات' :
            type === 'grammar' ? 'قواعد' : 'مختلط (كلمات وقواعد)'}
        مكون من ${questionCount} أسئلة
        لتعلم اللغة ${targetLanguage === 'english' ? 'الإنجليزية' :
            targetLanguage === 'french' ? 'الفرنسية' : 'العربية'}
        (المستخدم مستواه: ${userLevel === 'beginner' ? 'مبتدئ' :
            userLevel === 'intermediate' ? 'متوسط' : 'متقدم'}).

        لكل سؤال استخدم التنسيق:
        ---Q---
        س: [نص السؤال]
        أ: [الخيار الأول]
        ب: [الخيار الثاني]
        ج: [الخيار الثالث]
        د: [الخيار الرابع]
        جواب: [أ أو ب أو ج أو د]
        شرح: [شرح مختصر]
        ---ENDQ---

        افصل بين الأسئلة بسطر فارغ.`;

        return await this.sendMessage(prompt, []);
    },

    // ---- تصحيح الأخطاء اللغوية ----
    async correctText(text, targetLanguage) {
        const prompt = `قم بتصحيح الأخطاء اللغوية في النص التالي. النص مكتوب بـ${targetLanguage === 'english' ? 'الإنجليزية' :
            targetLanguage === 'french' ? 'الفرنسية' : 'العربية'}.

        النص: "${text}"

        أجب بالتنسيق التالي:
        ---CORRECTION---
        النص المصحح: [النص بعد التصحيح]
        الأخطاء:
        1. "[الخطأ]" ➜ "[التصحيح]" - [شرح بسيط]
        2. ...
        ---END---

        إذا لم تكن هناك أخطاء، اكتب "النص صحيح! 👏" مع عبارة تشجيعية.`;

        return await this.sendMessage(prompt, []);
    },

    // ---- اختبار صحة API Key ----
    async testKey(key) {
        // حفظ المفتاح مؤقتاً
        const originalKey = this.getKey();
        this.setKey(key);

        try {
            // إرسال رسالة اختبار بسيطة
            await this.sendMessage('مرحباً، قل: "مرحباً بك في LinguaAI!" فقط.');
            return true;
        } catch (error) {
            // استعادة المفتاح الأصلي
            Storage.saveAPIKey(originalKey);
            return false;
        }
    }
};
