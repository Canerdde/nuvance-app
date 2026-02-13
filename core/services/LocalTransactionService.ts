import { ITransactionService } from './ITransactionService';
import { Transaction } from '../types';

const STORAGE_KEY = 'nuvance_local_transactions';

export class LocalTransactionService implements ITransactionService {
    private getStorageData(): Transaction[] {
        if (typeof window === 'undefined') return [];
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    }

    private saveStorageData(data: Transaction[]) {
        if (typeof window === 'undefined') return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    async getTransactions(userId: string, context?: string, groupId?: string | null): Promise<Transaction[]> {
        let txs = this.getStorageData();
        if (context) {
            txs = txs.filter(t => t.context === context);
        }
        // In local mode, we ignore userId/groupId for now or treat all as local user
        return txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }

    async getTransactionById(id: string): Promise<Transaction | null> {
        const txs = this.getStorageData();
        return txs.find(t => t.id === id) || null;
    }

    async createTransaction(transaction: Omit<Transaction, 'id'>): Promise<Transaction> {
        const txs = this.getStorageData();
        const newTx: Transaction = {
            id: crypto.randomUUID(),
            ...transaction
        };
        txs.push(newTx);
        this.saveStorageData(txs);
        return newTx;
    }

    async updateTransaction(id: string, updates: Partial<Transaction>): Promise<Transaction> {
        const txs = this.getStorageData();
        const index = txs.findIndex(t => t.id === id);
        if (index === -1) throw new Error("Transaction not found");

        txs[index] = { ...txs[index], ...updates };
        this.saveStorageData(txs);
        return txs[index];
    }

    async deleteTransaction(id: string): Promise<void> {
        const txs = this.getStorageData();
        const filtered = txs.filter(t => t.id !== id);
        this.saveStorageData(filtered);
    }

    async getBalance(userId: string, context: string, groupId?: string | null): Promise<number> {
        const txs = await this.getTransactions(userId, context, groupId);
        return txs.reduce((acc, t) => {
            if (t.type === 'income' || t.type === 'receivable') return acc + Number(t.amount);
            if (t.type === 'expense' || t.type === 'debt') return acc - Number(t.amount);
            return acc;
        }, 0);
    }
}
