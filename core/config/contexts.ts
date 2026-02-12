import { ContextConfig, UserContext } from "../types";

export const CONTEXT_CONFIGS: Record<UserContext, ContextConfig> = {
    personal: {
        id: 'personal',
        label: 'Kişisel',
        icon: '👤',
        theme: {
            primaryColor: '#0070f3', // Blue
            accentColor: '#7928ca',
        },
        labels: {
            income: 'Gelir',
            expense: 'Gider',
            balance: 'Toplam Varlık',
        },
        features: {
            hasBudgetLimit: true,
            hasRecurring: true,
        }
    },
    student: {
        id: 'student',
        label: 'Öğrenci',
        icon: '🎓',
        theme: {
            primaryColor: '#ff0080', // Pink/Magenta pop
            accentColor: '#7928ca',
        },
        labels: {
            income: 'Harçlık / Burs',
            expense: 'Harcama',
            balance: 'Kalan Bakiye',
        },
        features: {
            hasBudgetLimit: false,
            hasRecurring: true, // Useful for Scholarships/Allowance
        }
    },
    debt: {
        id: 'debt',
        label: 'Borç & Alacak',
        icon: '🤝',
        theme: {
            primaryColor: '#00c2ff', // Cyan/Sky blue
            accentColor: '#0070f3',
        },
        labels: {
            income: 'Alacak',
            expense: 'Borç',
            balance: 'Net Durum',
        },
        features: {
            hasBudgetLimit: false,
            hasRecurring: false,
        }
    },
    family: {
        id: 'family',
        label: 'Aile',
        icon: '🏠',
        theme: {
            primaryColor: '#f5a623', // Orange/Warm
            accentColor: '#d35400',
        },
        labels: {
            income: 'Hane Geliri',
            expense: 'Hane Gideri',
            balance: 'Mevcut Durum',
        },
        features: {
            hasBudgetLimit: true,
            hasRecurring: true,
        }
    },
    wedding: {
        id: 'wedding',
        label: 'Özel Hedef',
        icon: '🎯',
        theme: {
            primaryColor: '#c0392b', // Elegant red
            accentColor: '#8e44ad',
        },
        labels: {
            income: 'Takı / Destek',
            expense: 'Hedef Masrafı',
            balance: 'Kalan Bütçe',
        },
        features: {
            hasBudgetLimit: true,
            hasRecurring: false,
        }
    },
    subscription: {
        id: 'subscription',
        label: 'Abonelik Takip',
        icon: '♻️',
        theme: {
            primaryColor: '#2ecc71', // Green
            accentColor: '#27ae60',
        },
        labels: {
            income: 'Ek Bütçe',
            expense: 'Abonelik',
            balance: 'Aylık Ödeme',
        },
        features: {
            hasBudgetLimit: false,
            hasRecurring: true, // Key feature for subscriptions
        }
    }
};
