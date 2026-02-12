
export const PERSONAL_EXPENSE_CATEGORIES = [
    { id: 'general', label: 'Diğer', icon: '🔹' },
    { id: 'food', label: 'Yemek', icon: '🍔' },
    { id: 'transport', label: 'Ulaşım', icon: '🚕' },
    { id: 'shopping', label: 'Alışveriş', icon: '🛍️' },
    { id: 'bills', label: 'Faturalar', icon: '📄' },
    { id: 'entertainment', label: 'Eğlence', icon: '🍿' },
];

export const PERSONAL_INCOME_CATEGORIES = [
    { id: 'general', label: 'Diğer', icon: '🔹' },
    { id: 'salary', label: 'Maaş', icon: '💰' },
    { id: 'freelance', label: 'Ek Gelir', icon: '💻' },
    { id: 'investment', label: 'Yatırım', icon: '📈' },
];

export const STUDENT_EXPENSE_CATEGORIES = [
    { id: 'general', label: 'Diğer', icon: '🔹' },
    { id: 'food', label: 'Yemek', icon: '🍔' },
    { id: 'canteen', label: 'Kantin', icon: '🥪' },
    { id: 'transport', label: 'Ulaşım', icon: '🚌' },
    { id: 'entertainment', label: 'Eğlence', icon: '🎮' },
    { id: 'education', label: 'Kitap / Eğitim', icon: '📚' },
];

export const STUDENT_INCOME_CATEGORIES = [
    { id: 'general', label: 'Diğer', icon: '🔹' },
    { id: 'allowance', label: 'Harçlık', icon: '💸' },
    { id: 'scholarship', label: 'Burs', icon: '🎓' },
    { id: 'kyk', label: 'KYK', icon: '🏛️' },
    { id: 'parttime', label: 'Part-time', icon: '☕' },
];

export const CATEGORY_LABELS: Record<string, string> = {
    // Shared / Personal
    'general': 'Diğer',
    'food': 'Yemek',
    'transport': 'Ulaşım',
    'shopping': 'Alışveriş',
    'bills': 'Faturalar',
    'entertainment': 'Eğlence',
    'salary': 'Maaş',
    'freelance': 'Ek Gelir',
    'investment': 'Yatırım',

    // Student Specific
    'canteen': 'Kantin',
    'education': 'Eğitim',
    'allowance': 'Harçlık',
    'scholarship': 'Burs',
    'kyk': 'KYK',
    'parttime': 'Part-time',
};
