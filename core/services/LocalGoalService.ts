import { IGoalService } from './IGoalService';
import { Goal, GoalContribution, GoalExpense } from '../types';

const GOALS_KEY = 'nuvance_local_goals';
const CONTRIBUTIONS_KEY = 'nuvance_local_contributions';
const EXPENSES_KEY = 'nuvance_local_expenses';

export class LocalGoalService implements IGoalService {
    private getGoalsData(): Goal[] {
        if (typeof window === 'undefined') return [];
        const data = localStorage.getItem(GOALS_KEY);
        return data ? JSON.parse(data) : [];
    }

    private saveGoalsData(data: Goal[]) {
        if (typeof window === 'undefined') return;
        localStorage.setItem(GOALS_KEY, JSON.stringify(data));
    }

    private getContributionsData(): GoalContribution[] {
        if (typeof window === 'undefined') return [];
        const data = localStorage.getItem(CONTRIBUTIONS_KEY);
        return data ? JSON.parse(data) : [];
    }

    private saveContributionsData(data: GoalContribution[]) {
        localStorage.setItem(CONTRIBUTIONS_KEY, JSON.stringify(data));
    }

    private getExpensesData(): GoalExpense[] {
        if (typeof window === 'undefined') return [];
        const data = localStorage.getItem(EXPENSES_KEY);
        return data ? JSON.parse(data) : [];
    }

    private saveExpensesData(data: GoalExpense[]) {
        localStorage.setItem(EXPENSES_KEY, JSON.stringify(data));
    }

    async getGoals(userId: string): Promise<Goal[]> {
        return this.getGoalsData().sort((a, b) => (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0));
    }

    async createGoal(goal: Omit<Goal, 'id' | 'currentAmount' | 'isCompleted' | 'createdAt'>): Promise<Goal> {
        const goals = this.getGoalsData();
        const newGoal: Goal = {
            id: crypto.randomUUID(),
            currentAmount: 0,
            isCompleted: false,
            createdAt: new Date().toISOString(),
            ...goal
        };
        goals.push(newGoal);
        this.saveGoalsData(goals);
        return newGoal;
    }

    async updateGoal(id: string, updates: Partial<Goal>): Promise<void> {
        const goals = this.getGoalsData();
        const index = goals.findIndex(g => g.id === id);
        if (index !== -1) {
            goals[index] = { ...goals[index], ...updates };
            this.saveGoalsData(goals);
        }
    }

    async deleteGoal(id: string): Promise<void> {
        const goals = this.getGoalsData();
        this.saveGoalsData(goals.filter(g => g.id !== id));
    }

    async getContributions(goalId: string): Promise<GoalContribution[]> {
        return this.getContributionsData().filter(c => c.goalId === goalId);
    }

    async addContribution(goalId: string, amount: number, note?: string): Promise<void> {
        const contributions = this.getContributionsData();
        contributions.push({
            id: crypto.randomUUID(),
            goalId,
            amount,
            note,
            date: new Date().toISOString()
        });
        this.saveContributionsData(contributions);

        const goals = this.getGoalsData();
        const goal = goals.find(g => g.id === goalId);
        if (goal) {
            goal.currentAmount += amount;
            this.saveGoalsData(goals);
        }
    }

    async getProjectItems(goalId: string): Promise<GoalExpense[]> {
        return this.getExpensesData().filter(e => e.goalId === goalId);
    }

    async addProjectItem(goalId: string, title: string, plannedAmount: number): Promise<void> {
        const expenses = this.getExpensesData();
        expenses.push({
            id: crypto.randomUUID(),
            goalId,
            title,
            plannedAmount,
            actualAmount: 0
        });
        this.saveExpensesData(expenses);
    }

    async updateProjectItem(id: string, updates: Partial<GoalExpense>): Promise<void> {
        const expenses = this.getExpensesData();
        const index = expenses.findIndex(e => e.id === id);
        if (index !== -1) {
            expenses[index] = { ...expenses[index], ...updates };
            this.saveExpensesData(expenses);
        }
    }
}
