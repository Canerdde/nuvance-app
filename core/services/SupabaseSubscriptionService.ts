import { ISubscriptionService } from './ISubscriptionService';
import { supabase } from '../lib/supabaseClient';
import { Subscription } from '../types';

export class SupabaseSubscriptionService implements ISubscriptionService {
    async getSubscriptions(userId: string): Promise<Subscription[]> {
        const { data, error } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('user_id', userId)
            .order('next_payment_date', { ascending: true });

        if (error) {
            console.error('Error fetching subscriptions:', error);
            throw error;
        }

        return data.map(this.mapToModel);
    }

    async createSubscription(sub: Omit<Subscription, 'id'>): Promise<Subscription> {
        const { data, error } = await supabase
            .from('subscriptions')
            .insert({
                user_id: sub.userId,
                name: sub.name,
                amount: sub.amount,
                currency: sub.currency,
                billing_cycle: sub.billingCycle,
                next_payment_date: sub.nextPaymentDate,
                category: sub.category,
                is_active: sub.isActive,
                is_trial: sub.isTrial,
                trial_end_date: sub.trialEndDate,
                auto_renew: sub.autoRenew,
                last_price_update_date: sub.lastPriceUpdateDate,
                old_amount: sub.oldAmount
            })
            .select()
            .single();

        if (error) {
            console.error('Error creating subscription:', error);
            throw error;
        }

        return this.mapToModel(data);
    }

    async updateSubscription(id: string, updates: Partial<Subscription>): Promise<void> {
        const dbUpdates: any = {};
        if (updates.name !== undefined) dbUpdates.name = updates.name;
        if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
        if (updates.currency !== undefined) dbUpdates.currency = updates.currency;
        if (updates.billingCycle !== undefined) dbUpdates.billing_cycle = updates.billingCycle;
        if (updates.nextPaymentDate !== undefined) dbUpdates.next_payment_date = updates.nextPaymentDate;
        if (updates.category !== undefined) dbUpdates.category = updates.category;
        if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
        if (updates.isTrial !== undefined) dbUpdates.is_trial = updates.isTrial;
        if (updates.trialEndDate !== undefined) dbUpdates.trial_end_date = updates.trialEndDate;
        if (updates.autoRenew !== undefined) dbUpdates.auto_renew = updates.autoRenew;
        if (updates.lastPriceUpdateDate !== undefined) dbUpdates.last_price_update_date = updates.lastPriceUpdateDate;
        if (updates.oldAmount !== undefined) dbUpdates.old_amount = updates.oldAmount;

        const { error } = await supabase
            .from('subscriptions')
            .update(dbUpdates)
            .eq('id', id);

        if (error) {
            console.error('Error updating subscription:', error);
            throw error;
        }
    }

    async deleteSubscription(id: string): Promise<void> {
        const { error } = await supabase
            .from('subscriptions')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Error deleting subscription:', error);
            throw error;
        }
    }

    private mapToModel(data: any): Subscription {
        return {
            id: data.id,
            userId: data.user_id,
            name: data.name,
            amount: Number(data.amount),
            currency: data.currency,
            billingCycle: data.billing_cycle,
            nextPaymentDate: data.next_payment_date,
            category: data.category,
            isActive: data.is_active,
            isTrial: data.is_trial,
            trialEndDate: data.trial_end_date,
            autoRenew: data.auto_renew,
            lastPriceUpdateDate: data.last_price_update_date,
            oldAmount: data.old_amount ? Number(data.old_amount) : undefined,
            createdAt: data.created_at
        };
    }
}
