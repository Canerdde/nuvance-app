import { Subscription } from "../types";

export interface ISubscriptionService {
    getSubscriptions(userId: string): Promise<Subscription[]>;
    createSubscription(subscription: Omit<Subscription, 'id'>): Promise<Subscription>;
    updateSubscription(id: string, updates: Partial<Subscription>): Promise<void>;
    deleteSubscription(id: string): Promise<void>;
}
