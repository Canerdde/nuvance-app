import { IGoalService } from './IGoalService';
import { supabase } from '../lib/supabaseClient';
import { Goal, GoalContribution, GoalExpense, GoalType } from '../types';

export class SupabaseGoalService implements IGoalService {
    async getGoals(userId: string): Promise<Goal[]> {
        const { data, error } = await supabase
            .from('goals')
            .select('*')
            .eq('user_id', userId)
            .order('priority', { ascending: false });

        if (error) throw error;
        return data.map(this.mapGoal);
    }

    async createGoal(goal: Omit<Goal, 'id' | 'currentAmount' | 'isCompleted' | 'createdAt'>): Promise<Goal> {
        const { data, error } = await supabase
            .from('goals')
            .insert({
                user_id: goal.userId,
                title: goal.title,
                type: goal.type,
                category: goal.category,
                target_amount: goal.targetAmount,
                monthly_plan: goal.monthlyPlan,
                target_date: goal.targetDate,
                image_url: goal.imageUrl,
                priority: goal.priority
            })
            .select()
            .single();

        if (error) throw error;
        return this.mapGoal(data);
    }

    async updateGoal(id: string, updates: Partial<Goal>): Promise<void> {
        const dbUpdates: any = {};
        if (updates.title) dbUpdates.title = updates.title;
        if (updates.targetAmount) dbUpdates.target_amount = updates.targetAmount;
        if (updates.currentAmount !== undefined) dbUpdates.current_amount = updates.currentAmount;
        if (updates.monthlyPlan !== undefined) dbUpdates.monthly_plan = updates.monthlyPlan;
        if (updates.targetDate !== undefined) dbUpdates.target_date = updates.targetDate;
        if (updates.isCompleted !== undefined) dbUpdates.is_completed = updates.isCompleted;
        if (updates.imageUrl !== undefined) dbUpdates.image_url = updates.imageUrl;
        if (updates.priority) dbUpdates.priority = updates.priority;

        const { error } = await supabase
            .from('goals')
            .update(dbUpdates)
            .eq('id', id);

        if (error) throw error;
    }

    async deleteGoal(id: string): Promise<void> {
        const { error } = await supabase
            .from('goals')
            .delete()
            .eq('id', id);

        if (error) throw error;
    }

    // --- Contributions (For Savings) ---
    async getContributions(goalId: string): Promise<GoalContribution[]> {
        const { data, error } = await supabase
            .from('goal_contributions')
            .select('*')
            .eq('goal_id', goalId)
            .order('date', { ascending: false });

        if (error) throw error;
        return data;
    }

    async addContribution(goalId: string, amount: number, note?: string): Promise<void> {
        const { error: insertError } = await supabase
            .from('goal_contributions')
            .insert({ goal_id: goalId, amount, note });

        if (insertError) throw insertError;

        // Update goal current_amount
        const { data: goal } = await supabase.from('goals').select('current_amount').eq('id', goalId).single();
        if (goal) {
            await this.updateGoal(goalId, { currentAmount: Number(goal.current_amount) + amount });
        }
    }

    // --- Expenses (For Projects) ---
    async getProjectItems(goalId: string): Promise<GoalExpense[]> {
        const { data, error } = await supabase
            .from('goal_expenses')
            .select('*')
            .eq('goal_id', goalId);

        if (error) throw error;
        return data.map(this.mapExpense);
    }

    async addProjectItem(goalId: string, title: string, plannedAmount: number): Promise<void> {
        const { error } = await supabase
            .from('goal_expenses')
            .insert({ goal_id: goalId, title, planned_amount: plannedAmount });

        if (error) throw error;
    }

    async updateProjectItem(id: string, updates: Partial<GoalExpense>): Promise<void> {
        const dbUpdates: any = {};
        if (updates.title) dbUpdates.title = updates.title;
        if (updates.plannedAmount) dbUpdates.planned_amount = updates.plannedAmount;
        if (updates.actualAmount !== undefined) dbUpdates.actual_amount = updates.actualAmount;

        const { error } = await supabase
            .from('goal_expenses')
            .update(dbUpdates)
            .eq('id', id);

        if (error) throw error;
    }

    private mapGoal(data: any): Goal {
        return {
            id: data.id,
            userId: data.user_id,
            title: data.title,
            type: data.type as GoalType,
            category: data.category,
            targetAmount: Number(data.target_amount),
            currentAmount: Number(data.current_amount),
            monthlyPlan: data.monthly_plan ? Number(data.monthly_plan) : undefined,
            targetDate: data.target_date,
            isCompleted: data.is_completed,
            imageUrl: data.image_url,
            priority: data.priority,
            createdAt: data.created_at
        };
    }

    private mapExpense(data: any): GoalExpense {
        return {
            id: data.id,
            goalId: data.goal_id,
            title: data.title,
            plannedAmount: Number(data.planned_amount),
            actualAmount: Number(data.actual_amount)
        };
    }
}
