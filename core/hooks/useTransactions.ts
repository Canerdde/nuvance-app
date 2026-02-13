import { useState, useEffect, useCallback } from 'react';
import { Transaction } from '../types';
import { useNuvanceContext } from '../context/ContextEngine';
import { useAuth } from '../context/AuthProvider';
import { useServices } from '../context/ServiceProvider';

export function useTransactions() {
    const { currentContext } = useNuvanceContext();
    const { user, authMode } = useAuth();
    const { transactionService } = useServices();

    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [balance, setBalance] = useState(0);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        if (!currentContext) return;
        setLoading(true);

        const userId = user?.id || 'guest';
        const isCloud = authMode === 'cloud' && !!user;
        const groupId = (isCloud && currentContext === 'family') ? user.groupId : null;

        try {
            const [txs, bal] = await Promise.all([
                transactionService.getTransactions(userId, currentContext, groupId),
                transactionService.getBalance(userId, currentContext, groupId)
            ]);
            setTransactions(txs);
            setBalance(bal);
        } catch (error) {
            console.error("Failed to fetch transactions", error);
        } finally {
            setLoading(false);
        }
    }, [currentContext, user]);

    useEffect(() => {
        refresh();
    }, [currentContext, authMode, user, refresh]);

    const calculateBalanceDelta = (amount: number, type: Transaction['type']): number => {
        let delta = 0;
        if (type === 'income' || type === 'receivable') delta = amount;
        else if (type === 'expense' || type === 'debt') delta = -amount;
        return Number(delta.toFixed(2));
    };

    const addTransaction = useCallback(async (amount: number, type: Transaction['type'], description: string, categoryId: string = 'general', meta?: any) => {
        if (!currentContext) return;

        const userId = user?.id || 'guest';
        const isCloud = authMode === 'cloud' && !!user;
        const groupId = (isCloud && currentContext === 'family') ? user.groupId : null;

        const newTxData: Omit<Transaction, 'id'> = {
            userId: userId,
            groupId: groupId || undefined,
            amount,
            type,
            description,
            date: new Date().toISOString(),
            context: currentContext,
            categoryId,
            meta
        };

        try {
            // Optimistic Update
            const tempId = crypto.randomUUID();
            const tempTx = { id: tempId, ...newTxData } as Transaction;
            setTransactions(prev => [tempTx, ...prev]);
            setBalance(prev => Number((prev + calculateBalanceDelta(amount, type)).toFixed(2)));

            const savedTx = await transactionService.createTransaction(newTxData);

            // Replace temp with real
            setTransactions(prev => prev.map(t => t.id === tempId ? savedTx : t));
        } catch (error) {
            console.error("Add failed, rolling back", error);
            refresh(); // Rollback on error
        }
    }, [currentContext, user, refresh]);

    const updateTransaction = useCallback(async (id: string, updates: Partial<Transaction>) => {
        if (!currentContext || !user) return;

        try {
            const oldTx = transactions.find(t => t.id === id);
            if (oldTx) {
                // Optimistic
                setTransactions(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
                if (updates.amount !== undefined || updates.type !== undefined) {
                    const oldDelta = calculateBalanceDelta(oldTx.amount, oldTx.type);
                    const newDelta = calculateBalanceDelta(updates.amount ?? oldTx.amount, updates.type ?? oldTx.type);
                    setBalance(prev => Number((prev - oldDelta + newDelta).toFixed(2)));
                }
            }

            await transactionService.updateTransaction(id, updates);
        } catch (error) {
            console.error("Update failed, rolling back", error);
            refresh();
        }
    }, [currentContext, user, transactions, refresh]);

    const deleteTransaction = useCallback(async (id: string) => {
        if (!currentContext || !user) return;

        try {
            const txToDelete = transactions.find(t => t.id === id);
            if (txToDelete) {
                // Optimistic
                setTransactions(prev => prev.filter(t => t.id !== id));
                setBalance(prev => Number((prev - calculateBalanceDelta(txToDelete.amount, txToDelete.type)).toFixed(2)));
            }

            await transactionService.deleteTransaction(id);
        } catch (error) {
            console.error("Delete failed, rolling back", error);
            refresh();
        }
    }, [currentContext, user, transactions, refresh]);

    return {
        transactions,
        balance,
        loading,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        refresh
    };
}
