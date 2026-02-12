import { ITransactionService } from './ITransactionService';
import { Transaction } from '../types';
import { supabase } from '../lib/supabaseClient';

export class SupabaseTransactionService implements ITransactionService {

    async getTransactions(userId: string, context?: string, groupId?: string | null): Promise<Transaction[]> {
        let query = supabase
            .from('transactions')
            .select('id, user_id, group_id, amount, type, category_id, context, date, description, meta')
            .order('date', { ascending: false });

        if (groupId) {
            query = query.eq('group_id', groupId);
        } else {
            query = query.eq('user_id', userId).is('group_id', null);
        }

        if (context) {
            query = query.eq('context', context);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching transactions:', error);
            return [];
        }

        // Map snake_case DB fields to camelCase Model if needed (Supabase returns what's in DB)
        // Assuming DB columns match Model or we map them here.
        // Our Plan says DB: category_id, user_id. Model: categoryId, userId.
        return data.map((t: any) => ({
            id: t.id,
            userId: t.user_id,
            groupId: t.group_id,
            amount: t.amount,
            type: t.type,
            categoryId: t.category_id,
            context: t.context,
            date: t.date,
            description: t.description,
            meta: t.meta
        }));
    }

    async createTransaction(transaction: Omit<Transaction, 'id'>): Promise<Transaction> {
        // Map camelCase Model to snake_case DB
        const dbPayload = {
            user_id: transaction.userId,
            group_id: transaction.groupId,
            amount: transaction.amount,
            type: transaction.type,
            category_id: transaction.categoryId,
            context: transaction.context,
            date: transaction.date,
            description: transaction.description,
            meta: transaction.meta
        };

        const { data, error } = await supabase
            .from('transactions')
            .insert(dbPayload)
            .select('id')
            .single();

        if (error) {
            console.error('Error adding transaction:', error);
            throw error;
        }

        return { id: data.id, ...transaction } as Transaction;
    }

    async getTransactionById(id: string): Promise<Transaction | null> {
        const { data, error } = await supabase
            .from('transactions')
            .select('id, user_id, group_id, amount, type, category_id, context, date, description, meta')
            .eq('id', id)
            .single();

        if (error || !data) return null;

        return this.mapToModel(data);
    }

    async updateTransaction(id: string, transaction: Partial<Transaction>): Promise<Transaction> {
        // Create snake_case payload
        const dbPayload: any = {};
        if (transaction.userId) dbPayload.user_id = transaction.userId;
        if (transaction.groupId) dbPayload.group_id = transaction.groupId;
        if (transaction.amount) dbPayload.amount = transaction.amount;
        if (transaction.type) dbPayload.type = transaction.type;
        if (transaction.categoryId) dbPayload.category_id = transaction.categoryId;
        if (transaction.context) dbPayload.context = transaction.context;
        if (transaction.date) dbPayload.date = transaction.date;
        if (transaction.description) dbPayload.description = transaction.description;
        if (transaction.meta) dbPayload.meta = transaction.meta;

        const { data, error } = await supabase
            .from('transactions')
            .update(dbPayload)
            .eq('id', id)
            .select('id')
            .single();

        if (error) throw error;
        return { id: data.id, ...transaction } as Transaction;
    }

    async deleteTransaction(id: string): Promise<void> {
        const { error } = await supabase
            .from('transactions')
            .delete()
            .eq('id', id);

        if (error) throw error;
    }

    async getBalance(userId: string, context: string, groupId?: string | null): Promise<number> {
        let query = supabase
            .from('transactions')
            .select('amount, type');

        if (groupId) {
            query = query.eq('group_id', groupId);
        } else {
            query = query.eq('user_id', userId).is('group_id', null);
        }

        if (context) {
            query = query.eq('context', context);
        }

        const { data, error } = await query;

        if (error || !data) {
            console.error('Error calculating balance:', error);
            return 0;
        }

        return data.reduce((acc: number, t: any) => {
            if (t.type === 'income' || t.type === 'receivable') return acc + Number(t.amount);
            if (t.type === 'expense' || t.type === 'debt') return acc - Number(t.amount);
            return acc;
        }, 0);
    }

    private mapToModel(data: any): Transaction {
        return {
            id: data.id,
            userId: data.user_id,
            groupId: data.group_id,
            amount: Number(data.amount),
            type: data.type,
            categoryId: data.category_id,
            context: data.context,
            date: data.date,
            description: data.description,
            meta: data.meta
        };
    }
}
