import { ITransactionService } from "./ITransactionService";
import { Transaction } from "../types";

export class MockTransactionService implements ITransactionService {
    private transactions: Transaction[] = [
        // Personal Data
        { id: '1', userId: 'demo-user', amount: 15000, type: 'income', categoryId: 'salary', context: 'personal', date: new Date(Date.now() - 86400000 * 2).toISOString(), description: 'Maaş' },
        { id: '2', userId: 'demo-user', amount: 350, type: 'expense', categoryId: 'food', context: 'personal', date: new Date(Date.now() - 86400000).toISOString(), description: 'Market', meta: { isRecurring: false } },

        // Student Data
        { id: '3', userId: 'demo-user', amount: 5000, type: 'income', categoryId: 'allowance', context: 'student', date: new Date(Date.now() - 86400000 * 5).toISOString(), description: 'Babamdan Harçlık' },
        { id: '4', userId: 'demo-user', amount: 120, type: 'expense', categoryId: 'food', context: 'student', date: new Date(Date.now() - 3600000).toISOString(), description: 'Kantin', meta: { isRecurring: false } },

        // Borç & Alacak Data
        { id: '5', userId: 'demo-user', amount: 2500, type: 'receivable', categoryId: 'general', context: 'debt', date: new Date(Date.now() - 86400000 * 2).toISOString(), description: 'Laptop Satışı', meta: { relatedPerson: 'Ali', dueDate: new Date(Date.now() + 86400000 * 5).toISOString() } },
        { id: '6', userId: 'demo-user', amount: 1500, type: 'debt', categoryId: 'general', context: 'debt', date: new Date(Date.now() - 86400000 * 5).toISOString(), description: 'Kira Borcu', meta: { relatedPerson: 'Emlakçı', dueDate: new Date(Date.now() - 86400000 * 1).toISOString(), isCompleted: false } },

        // Family Data (Shared)
        { id: '7', userId: 'demo-user', amount: 500, type: 'income', categoryId: 'contribution', context: 'family', date: new Date(Date.now() - 86400000 * 1).toISOString(), description: 'Ortak Hesaba Katkı' },
        { id: '8', userId: 'spouse-user', groupId: 'family-1', amount: 850, type: 'expense', categoryId: 'groceries', context: 'family', date: new Date(Date.now() - 4000000).toISOString(), description: 'Haftalık Pazar Alışverişi' },
    ];

    constructor() {
        // No-op
    }

    // Simulate network delay
    private async delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async getTransactions(userId: string, context?: string): Promise<Transaction[]> {
        await this.delay(500);

        // Simple Recurring Logic Simulation
        // In a real app, this would be a background job or a check on login
        this.processRecurringTransactions();

        return this.transactions.filter(t =>
            t.userId === userId &&
            (!context || t.context === context)
        ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }

    private processRecurringTransactions() {
        const now = new Date();
        const newTransactions: Transaction[] = [];

        this.transactions.forEach(t => {
            if (t.meta?.isRecurring && t.meta.recurrenceInterval === 'monthly') {
                // Check if we need to generate a new one for this month
                // This is a very basic mock implementation
                const lastDate = new Date(t.date);
                if (lastDate.getMonth() !== now.getMonth() && lastDate < now) {
                    // Avoid duplicates in mock by checking if similar exists for this month
                    const hasGiven = this.transactions.some(dup =>
                        dup.description === t.description &&
                        dup.amount === t.amount &&
                        new Date(dup.date).getMonth() === now.getMonth()
                    );

                    if (!hasGiven) {
                        newTransactions.push({
                            ...t,
                            id: Math.random().toString(36).substring(7),
                            date: new Date().toISOString(), // Created "now"
                            meta: { ...t.meta, isRecurring: false } // Child is not recurring itself (usually parent is template)
                        });
                    }
                }
            }
        });

        this.transactions = [...this.transactions, ...newTransactions];
    }

    async getTransactionById(id: string): Promise<Transaction | null> {
        await this.delay(200);
        return this.transactions.find(t => t.id === id) || null;
    }

    async createTransaction(transaction: Omit<Transaction, 'id'>): Promise<Transaction> {
        await this.delay(500);
        const newTransaction: Transaction = {
            ...transaction,
            id: Math.random().toString(36).substring(7),
        };
        this.transactions.push(newTransaction);
        return newTransaction;
    }

    async updateTransaction(id: string, transaction: Partial<Transaction>): Promise<Transaction> {
        await this.delay(500);
        const index = this.transactions.findIndex(t => t.id === id);
        if (index === -1) throw new Error("Transaction not found");

        this.transactions[index] = { ...this.transactions[index], ...transaction };
        return this.transactions[index];
    }

    async deleteTransaction(id: string): Promise<void> {
        await this.delay(300);
        this.transactions = this.transactions.filter(t => t.id !== id);
    }

    async getBalance(userId: string, context: string): Promise<number> {
        await this.delay(200);
        const txs = this.transactions.filter(t => t.userId === userId && t.context === context);
        return txs.reduce((acc, t) => {
            if (t.type === 'income') return acc + t.amount;
            if (t.type === 'expense') return acc - t.amount;
            return acc;
        }, 0);
    }
}
