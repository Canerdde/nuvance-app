import React, { useState, useCallback, useMemo } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { useTransactions } from '../../core/hooks/useTransactions';
import { AddTransactionModal } from '../transaction/AddTransactionModal';
import { PersonalDashboard } from '@/ui/dashboard/PersonalDashboard';
import { StudentDashboard } from '@/ui/dashboard/StudentDashboard';
import { DebtDashboard } from '@/ui/dashboard/DebtDashboard';
import { FamilyDashboard } from '@/ui/dashboard/FamilyDashboard';
import { SubscriptionDashboard } from '@/ui/dashboard/SubscriptionDashboard';
import { GoalDashboard } from '@/ui/dashboard/GoalDashboard';

// Sub-components
import DashboardHeader from './components/DashboardHeader';
import SummaryCards from './components/SummaryCards';
import RecentTransactions from './components/RecentTransactions';
import FAB from './components/FAB';

export const Dashboard = () => {
    const { config, setContext, currentContext } = useNuvanceContext();
    const { balance, transactions, loading, refresh } = useTransactions();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const formatMoney = useCallback((amount: number, currency: string = 'TRY') => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    }, []);

    const handleOpenModal = useCallback(() => setIsAddModalOpen(true), []);
    const handleCloseModal = useCallback(() => { setIsAddModalOpen(false); refresh(); }, [refresh]);

    if (!config) return null;

    if (currentContext === 'personal') return <PersonalDashboard />;
    if (currentContext === 'debt') return <DebtDashboard />;
    if (currentContext === 'student') return <StudentDashboard />;
    if (currentContext === 'family') return <FamilyDashboard />;
    if (currentContext === 'wedding') return <GoalDashboard />;
    if (currentContext === 'subscription') return <SubscriptionDashboard />;

    return (
        <div style={{ padding: '20px', paddingBottom: '100px', maxWidth: '600px', margin: '0 auto' }}>
            <AddTransactionModal
                isOpen={isAddModalOpen}
                onClose={handleCloseModal}
            />

            <DashboardHeader
                config={config}
                onSetContext={setContext}
            />

            <SummaryCards
                config={config}
                balance={balance}
                loading={loading}
                formatMoney={formatMoney}
            />

            <RecentTransactions
                transactions={transactions}
                loading={loading}
                config={config}
                formatMoney={formatMoney}
                onAddClick={handleOpenModal}
            />

            <FAB config={config} onClick={handleOpenModal} />
        </div>
    );
};
