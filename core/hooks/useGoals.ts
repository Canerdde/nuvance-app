import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthProvider';
import { Goal, GoalContribution, GoalExpense } from '../types';
import { useServices } from '../context/ServiceProvider';

export function useGoals() {
    const { user, authMode } = useAuth();
    const { goalService } = useServices();
    const [goals, setGoals] = useState<Goal[]>([]);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        setLoading(true);
        const userId = user?.id || 'guest';
        try {
            const data = await goalService.getGoals(userId);
            setGoals(data || []);
        } catch (error) {
            console.error("Failed to fetch goals", error);
        } finally {
            setLoading(false);
        }
    }, [user, goalService]);

    useEffect(() => {
        refresh();
    }, [authMode, user, refresh]);

    const createGoal = useCallback(async (goal: Omit<Goal, 'id' | 'userId' | 'currentAmount' | 'isCompleted' | 'createdAt'>) => {
        const userId = user?.id || 'guest';
        const tempId = crypto.randomUUID();
        const tempGoal = { id: tempId, userId: userId, currentAmount: 0, isCompleted: false, createdAt: new Date().toISOString(), ...goal } as Goal;

        try {
            // Optimistic
            setGoals(prev => [tempGoal, ...prev]);

            const newGoal = await goalService.createGoal({ ...goal, userId: userId });

            // Replace temp with real
            setGoals(prev => prev.map(g => g.id === tempId ? newGoal : g));
            return newGoal;
        } catch (error) {
            console.error("Failed to create goal", error);
            refresh();
        }
    }, [user, goalService, refresh]);

    const updateGoal = useCallback(async (id: string, updates: Partial<Goal>) => {
        try {
            setGoals(prev => prev.map(g => g.id === id ? { ...g, ...updates } : g));
            await goalService.updateGoal(id, updates);
        } catch (error) {
            console.error("Failed to update goal", error);
            refresh();
        }
    }, [refresh]);

    const addContribution = useCallback(async (goalId: string, amount: number, note?: string) => {
        try {
            // Optimistic amount update on the goal list
            setGoals(prev => prev.map(g => g.id === goalId ? { ...g, currentAmount: Number((g.currentAmount + amount).toFixed(2)) } : g));
            await goalService.addContribution(goalId, amount, note);
        } catch (error) {
            console.error("Failed to add contribution", error);
            refresh();
        }
    }, [refresh]);

    const getGoalDetails = useCallback(async (goalId: string) => {
        const contributions = await goalService.getContributions(goalId);
        const projectItems = await goalService.getProjectItems(goalId);
        return { contributions, projectItems };
    }, []);

    const addProjectItem = useCallback(async (goalId: string, title: string, plannedAmount: number) => {
        try {
            await goalService.addProjectItem(goalId, title, plannedAmount);
            // We need to fetch details or we can't easily optimistic update nested project items
            // But we can at least refresh to reflect changes
            await refresh();
        } catch (error) {
            console.error("Failed to add project item", error);
            refresh();
        }
    }, [refresh]);

    const updateProjectItem = useCallback(async (id: string, updates: Partial<GoalExpense>) => {
        try {
            await goalService.updateProjectItem(id, updates);
            await refresh();
        } catch (error) {
            console.error("Failed to update project item", error);
            refresh();
        }
    }, [refresh]);

    const deleteGoal = useCallback(async (id: string) => {
        try {
            setGoals(prev => prev.filter(g => g.id !== id));
            await goalService.deleteGoal(id);
        } catch (error) {
            console.error("Failed to delete goal", error);
            refresh();
        }
    }, [refresh]);

    return {
        goals,
        loading,
        createGoal,
        updateGoal,
        deleteGoal,
        addContribution,
        getGoalDetails,
        addProjectItem,
        updateProjectItem,
        refresh
    };
}
