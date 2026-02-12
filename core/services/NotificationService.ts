"use client";

import { Transaction } from '../types';

export class NotificationService {
    static async requestPermission(): Promise<boolean> {
        if (!("Notification" in window)) return false;
        if (Notification.permission === "granted") return true;

        const permission = await Notification.requestPermission();
        return permission === "granted";
    }

    static async showMonthlyClosing(monthName: string, stats: { expense: number, income: number, topSpender: string }) {
        if (!("Notification" in window) || Notification.permission !== "granted") return;

        const title = `${monthName} Ayı Aile Özeti Hazır 🏠`;
        const options = {
            body: `Toplam ₺${stats.expense} harcama, ₺${stats.income} gelir.\nEn çok harcama: ${stats.topSpender}`,
            icon: '/next.svg', // Fallback icon
            badge: '/next.svg',
            tag: `monthly-closing-${monthName}`, // Avoid duplicates
        };

        new Notification(title, options);
    }

    static isSupported(): boolean {
        return typeof window !== 'undefined' && "Notification" in window;
    }

    static getPlatformHint(): string | null {
        if (typeof window === 'undefined') return null;

        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
        const isStandalone = (window.navigator as any).standalone || window.matchMedia('(display-mode: standalone)').matches;

        if (isIOS && !isStandalone) {
            return "iOS'da bildirimler için uygulamayı 'Ana Ekrana Ekle' yapmalısın.";
        }
        return null;
    }

    static checkAndNotify(currentMonth: number, currentYear: number, monthName: string, stats: { expense: number, income: number, topSpender: string }) {
        if (!this.isSupported()) return;
        const lastNotified = localStorage.getItem('nuvance_last_family_closure');
        const currentTag = `${currentYear}-${currentMonth}`;

        if (lastNotified !== currentTag) {
            if (stats.expense > 0 || stats.income > 0) {
                this.showMonthlyClosing(monthName, stats);
                localStorage.setItem('nuvance_last_family_closure', currentTag);
            }
        }
    }
}
