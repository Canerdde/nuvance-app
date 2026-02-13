import { ISubscriptionService } from './ISubscriptionService';
import { Subscription } from '../types';

const STORAGE_KEY = 'nuvance_local_subscriptions';

export class LocalSubscriptionService implements ISubscriptionService {
    private getStorageData(): Subscription[] {
        if (typeof window === 'undefined') return [];
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    }

    private saveStorageData(data: Subscription[]) {
        if (typeof window === 'undefined') return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    async getSubscriptions(userId: string): Promise<Subscription[]> {
        return this.getStorageData().sort((a, b) => new Date(a.nextPaymentDate).getTime() - new Date(b.nextPaymentDate).getTime());
    }

    async createSubscription(subscription: Omit<Subscription, 'id'>): Promise<Subscription> {
        const subs = this.getStorageData();
        const newSub: Subscription = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            ...subscription
        };
        subs.push(newSub);
        this.saveStorageData(subs);
        return newSub;
    }

    async updateSubscription(id: string, updates: Partial<Subscription>): Promise<void> {
        const subs = this.getStorageData();
        const index = subs.findIndex(s => s.id === id);
        if (index !== -1) {
            subs[index] = { ...subs[index], ...updates };
            this.saveStorageData(subs);
        }
    }

    async deleteSubscription(id: string): Promise<void> {
        const subs = this.getStorageData();
        this.saveStorageData(subs.filter(s => s.id !== id));
    }
}
