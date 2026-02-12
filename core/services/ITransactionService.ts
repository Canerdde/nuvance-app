import { Transaction } from "../types";

export interface ITransactionService {
    getTransactions(userId: string, context?: string, groupId?: string | null): Promise<Transaction[]>;
    getTransactionById(id: string): Promise<Transaction | null>;
    createTransaction(transaction: Omit<Transaction, 'id'>): Promise<Transaction>;
    updateTransaction(id: string, transaction: Partial<Transaction>): Promise<Transaction>;
    deleteTransaction(id: string): Promise<void>;
    getBalance(userId: string, context: string, groupId?: string | null): Promise<number>;
}
