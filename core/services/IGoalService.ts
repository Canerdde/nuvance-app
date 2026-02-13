import { Goal, GoalContribution, GoalExpense } from "../types";

export interface IGoalService {
    getGoals(userId: string): Promise<Goal[]>;
    createGoal(goal: Omit<Goal, 'id' | 'currentAmount' | 'isCompleted' | 'createdAt'>): Promise<Goal>;
    updateGoal(id: string, updates: Partial<Goal>): Promise<void>;
    deleteGoal(id: string): Promise<void>;

    // Contributions (Savings)
    getContributions(goalId: string): Promise<GoalContribution[]>;
    addContribution(goalId: string, amount: number, note?: string): Promise<void>;

    // Project Items (Expenses)
    getProjectItems(goalId: string): Promise<GoalExpense[]>;
    addProjectItem(goalId: string, title: string, plannedAmount: number): Promise<void>;
    updateProjectItem(id: string, updates: Partial<GoalExpense>): Promise<void>;
}
