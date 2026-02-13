import { useState, useEffect, useCallback } from 'react';
import { Subscription } from '../types';
import { useAuth } from '../context/AuthProvider';
import { useServices } from '../context/ServiceProvider';

export function useSubscriptions() {
    const { user, authMode } = useAuth();
    const { subscriptionService: subService } = useServices();
    const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        setLoading(true);
        const userId = user?.id || 'guest';
        try {
            const subs = await subService.getSubscriptions(userId);
            setSubscriptions(subs || []);
        } catch (error) {
            console.error("Failed to fetch subscriptions", error);
        } finally {
            setLoading(false);
        }
    }, [user, subService]);

    useEffect(() => {
        refresh();
    }, [authMode, user, refresh]);

    const addSubscription = useCallback(async (sub: Omit<Subscription, 'id' | 'userId'>) => {
        const userId = user?.id || 'guest';
        const tempId = crypto.randomUUID();
        const tempSub = { id: tempId, userId: userId, ...sub } as Subscription;

        try {
            // Optimistic
            setSubscriptions(prev => [tempSub, ...prev]);

            const savedSub = await subService.createSubscription({
                ...sub,
                userId: userId
            });

            // Replace temp with real
            setSubscriptions(prev => prev.map(s => s.id === tempId ? savedSub : s));
        } catch (error) {
            console.error("Failed to add subscription", error);
            refresh();
        }
    }, [user, subService, refresh]);

    const updateSubscription = useCallback(async (id: string, updates: Partial<Subscription>) => {
        try {
            // Optimistic
            setSubscriptions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
            await subService.updateSubscription(id, updates);
        } catch (error) {
            console.error("Failed to update subscription", error);
            refresh();
        }
    }, [refresh]);

    const deleteSubscription = useCallback(async (id: string) => {
        try {
            // Optimistic
            setSubscriptions(prev => prev.filter(s => s.id !== id));
            await subService.deleteSubscription(id);
        } catch (error) {
            console.error("Failed to delete subscription", error);
            refresh();
        }
    }, [refresh]);

    return {
        subscriptions,
        loading,
        addSubscription,
        updateSubscription,
        deleteSubscription,
        refresh
    };
}
