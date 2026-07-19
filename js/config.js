/* ============================================================
   config.js - الإعدادات والثوابت العامة للتطبيق
   يحتوي على: إعدادات API، مستويات XP، تعريف الإنجازات
   ============================================================ */

// ---- إعدادات Google AI API ----
const API_CONFIG = {
    // نموذج Gemini المستخدم
    model: 'gemini-2.0-flash',

    // الرابط الأساسي للـ API
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models/',

    // درجة الإبداع (0 - 1)
    temperature: 0.7,

    // الحد الأقصى للرموز في الرد
    maxOutputTokens: 2048,

    // تعليمات النظام (System Prompt) للمساعدة في تعلم اللغات
    systemInstruction: `أنت معلم لغات خبير وودود. تتحدث العربية بطلاقة وتستطيع تعليم الإنجليزية والفرنسية والعربية.
    دورك:
    - ساعد المستخدم في تعلم اللغة التي يختارها
    - صحح الأخطاء اللغوية واشرحها بطريقة مبسطة
    - أنشئ تمارين واختبارات حسب مستوى المستخدم
    - شجّع المستخدم وامدحه عند الإجابة الصحيحة
    - استخدم الرموز التعبيرية (إيموجي) باعتدال
    - أجب بإيجاز وفعالية

    عند إنشاء تمارين أو اختبارات، استخدم التنسيق التالي بالضبط:
    ---EXERCISE---
    السؤال: [نص السؤال]
    أ: [الخيار الأول]
    ب: [الخيار الثاني]
    ج: [الخيار الثالث]
    د: [الخيار الرابع]
    الإجابة الصحيحة: [الحرف الصحيح]
    الشرح: [شرح الإجابة]
    ---END---
    `
};

// ---- نظام XP والمستويات ----
const LEVEL_CONFIG = {
    // XP الأساسي لكل مستوى (المستوى 1 = 100 XP، المستوى 2 = 200 XP...)
    baseXP: 100,

    // مضاعف الزيادة لكل مستوى
    multiplier: 1.5,

    // XP المكتسب لكل نشاط
    rewards: {
        messageSent: 2,          // إرسال رسالة في الدردشة
        exerciseCompleted: 15,   // إكمال تمرين
        exerciseCorrect: 10,     // إجابة صحيحة في التمرين
        quizCompleted: 25,       // إكمال اختبار كامل
        quizCorrect: 5,         // إجابة صحيحة في الاختبار
        correctionUsed: 8,      // استخدام تصحيح الأخطاء
        dailyStreak: 20,        // مكافأة الـ Streak اليومي
        achievement: 50         // فتح إنجاز جديد
    }
};

// ---- دالة حساب XP المطلوب للمستوى ----
function getXPForLevel(level) {
    return Math.floor(LEVEL_CONFIG.baseXP * Math.pow(LEVEL_CONFIG.multiplier, level - 1));
}

// ---- تعريف الإنجازات ----
const ACHIEVEMENTS = [
    {
        id: 'first_message',
        name: 'الخطوة الأولى',
        description: 'أرسل أول رسالة في الدردشة',
        icon: '💬',
        condition: (stats) => stats.messagesSent >= 1
    },
    {
        id: 'chatterbox',
        name: 'ثرثار',
        description: 'أرسل 50 رسالة في الدردشة',
        icon: '🗣️',
        condition: (stats) => stats.messagesSent >= 50
    },
    {
        id: 'first_exercise',
        name: 'متدرب جديد',
        description: 'أكمل أول تمرين',
        icon: '🎯',
        condition: (stats) => stats.exercisesCompleted >= 1
    },
    {
        id: 'exercise_master',
        name: 'سيد التمارين',
        description: 'أكمل 20 تمريناً',
        icon: '💪',
        condition: (stats) => stats.exercisesCompleted >= 20
    },
    {
        id: 'first_quiz',
        name: 'مختبِر',
        description: 'أكمل أول اختبار',
        icon: '📝',
        condition: (stats) => stats.quizzesCompleted >= 1
    },
    {
        id: 'quiz_champion',
        name: 'بطل الاختبارات',
        description: 'حقق درجة 100% في أي اختبار',
        icon: '🏆',
        condition: (stats) => stats.perfectQuiz === true
    },
    {
        id: 'streak_3',
        name: 'متواصل',
        description: 'حقق Streak لمدة 3 أيام متتالية',
        icon: '🔥',
        condition: (stats) => stats.streak >= 3
    },
    {
        id: 'streak_7',
        name: 'أسبوع من الاجتهاد',
        description: 'حقق Streak لمدة 7 أيام متتالية',
        icon: '🌟',
        condition: (stats) => stats.streak >= 7
    },
    {
        id: 'streak_30',
        name: 'أسطورة الالتزام',
        description: 'حقق Streak لمدة 30 يوماً متتالياً',
        icon: '👑',
        condition: (stats) => stats.streak >= 30
    },
    {
        id: 'level_5',
        name: 'متعلم جاد',
        description: 'وصل إلى المستوى 5',
        icon: '⭐',
        condition: (stats) => stats.level >= 5
    },
    {
        id: 'level_10',
        name: 'خبير',
        description: 'وصل إلى المستوى 10',
        icon: '💎',
        condition: (stats) => stats.level >= 10
    },
    {
        id: 'correction_10',
        name: 'مصحح دقيق',
        description: 'استخدم تصحيح الأخطاء 10 مرات',
        icon: '🔍',
        condition: (stats) => stats.correctionsUsed >= 10
    },
    {
        id: 'vocab_100',
        name: 'قاموس متنقل',
        description: 'تعلم 100 كلمة جديدة',
        icon: '📚',
        condition: (stats) => stats.wordsLearned >= 100
    }
];

// ---- أسماء الأيام بالعربية ----
const DAY_NAMES_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
