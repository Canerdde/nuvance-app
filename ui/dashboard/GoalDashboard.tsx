"use client";

import React, { useState, useMemo } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { useGoals } from '../../core/hooks/useGoals';
import { useTransactions } from '../../core/hooks/useTransactions';
import { useSubscriptions } from '../../core/hooks/useSubscriptions';
import { AddGoalModal } from '@/ui/goal/AddGoalModal';
import { GoalDetailView } from '@/ui/goal/GoalDetailView';
import { Goal, GoalCategory } from '../../core/types';

export const GoalDashboard = () => {
    const { config, setContext } = useNuvanceContext();
    const { goals, loading, addContribution, addProjectItem, updateGoal, refresh } = useGoals();
    const { transactions } = useTransactions();
    const { subscriptions } = useSubscriptions();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);

    const formatMoney = (amount: number) => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency: 'TRY',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const getMotivationMessage = (progress: number) => {
        if (progress === 0) return "Başlamak en zoruydu. İlk adımı attın! 🚀";
        if (progress < 25) return "Küçük adımlar, büyük hedefler! Birikmeye başladı. 🌱";
        if (progress < 50) return "İstikrarlı gidiyorsun. Plan tıkır tıkır işliyor. 💪";
        if (progress < 75) return "Yarısını geçtin! Hedef artık çok daha yakın. 🎯";
        if (progress < 100) return "Son düzlükteyiz! Neredeyse oradasın. 🏁";
        return "Tebrikler! Hedefe ulaştın. 🎉";
    };
    // --- WOW Feature: Financial Analysis ---
    // Calculate monthly saving capacity (Last 30 days for better stability)
    const savingCapacity = useMemo(() => {
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));

        const relevantTx = transactions.filter(t =>
            new Date(t.date) >= thirtyDaysAgo &&
            (t.context === 'personal' || t.context === 'student')
        );
        const income = relevantTx.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const expense = relevantTx.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

        // Subtract Subscriptions
        const subLoad = subscriptions.reduce((sum, s) => {
            const amount = s.billingCycle === 'yearly' ? s.amount / 12 : s.amount;
            return sum + amount;
        }, 0);

        return Math.max(0, income - expense - subLoad);
    }, [transactions, subscriptions]);

    const activeGoals = useMemo(() => goals.filter(g => !g.isCompleted), [goals]);

    const sortedGoals = useMemo(() => {
        return [...activeGoals].sort((a, b) => {
            const pMap = { high: 3, medium: 2, low: 1 };
            return pMap[b.priority] - pMap[a.priority];
        });
    }, [activeGoals]);

    const getHealthStatus = useMemo(() => {
        return (goal: Goal) => {
            if (goal.monthlyPlan && savingCapacity < goal.monthlyPlan) return { label: 'Riskte', color: '#f87171' };
            if (goal.currentAmount === 0 && goal.createdAt) {
                const daysOld = (Date.now() - new Date(goal.createdAt).getTime()) / (1000 * 60 * 60 * 24);
                if (daysOld > 30) return { label: 'Yavaş', color: '#fbbf24' };
            }
            return { label: 'Yolunda', color: '#4ade80' };
        };
    }, [savingCapacity]);

    // --- UX: Auto-Onboarding ---
    React.useEffect(() => {
        if (!loading && goals.length === 0 && !isAddModalOpen) {
            setIsAddModalOpen(true);
        }
    }, [loading, goals.length, isAddModalOpen]);

    if (!config) return null;

    return (
        <div style={{ padding: '20px', paddingBottom: '100px', maxWidth: '600px', margin: '0 auto' }}>
            <AddGoalModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onGoalAdded={refresh}
            />

            {/* Header */}
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', paddingTop: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        width: '40px', height: '40px', borderRadius: '50%',
                        background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '20px', fontWeight: 'bold', color: '#fff'
                    }}>
                        🎯
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.2rem', fontWeight: '800' }}>Özel Hedefler</h1>
                        <p style={{ fontSize: '0.8rem', color: '#888' }}>Finansal Gelecek Planı</p>
                    </div>
                </div>
                <button
                    onClick={() => setContext(null)}
                    style={{ background: '#2c2c2e', border: 'none', padding: '8px 16px', borderRadius: '20px', color: '#fff', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                    ⇄ Değiştir
                </button>
            </header>

            {/* Smart Analysis Banner */}
            <div style={{
                background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)',
                padding: '20px', borderRadius: '24px', marginBottom: '32px'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '0.85rem', color: '#888', fontWeight: '600' }}>AYLIK TASARRUF KAPASİTESİ</span>
                    <span style={{ fontSize: '1.1rem', fontWeight: '800', color: '#4ade80' }}>{formatMoney(savingCapacity)}</span>
                </div>
                <p style={{ fontSize: '0.8rem', color: '#666', lineHeight: '1.5' }}>
                    Kişisel harcamaların ve abonelik yükün sonrası kalan miktar. Bu miktarı hedeflerin için kullanabilirsin.
                </p>
            </div>

            {/* Goals List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {loading ? null : (
                    <>
                        {selectedGoal && (
                            <GoalDetailView
                                goal={selectedGoal}
                                savingCapacity={savingCapacity}
                                onClose={() => { setSelectedGoal(null); refresh(); }}
                            />
                        )}
                    </>
                )}
                {loading ? (
                    <p style={{ textAlign: 'center', color: '#666' }}>Yükleniyor...</p>
                ) : activeGoals.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '24px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                        <p style={{ fontSize: '1.5rem', marginBottom: '8px' }}>✨</p>
                        <p style={{ color: '#888', fontSize: '0.9rem' }}>Henüz bir hedefin yok. İlk hayalini kurmaya ne dersin?</p>
                    </div>
                ) : sortedGoals.map(goal => {
                    const progress = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100);
                    const health = getHealthStatus(goal);

                    return (
                        <div key={goal.id}
                            onClick={() => setSelectedGoal(goal)}
                            style={{
                                background: '#1c1c1e', borderRadius: '28px', overflow: 'hidden',
                                border: '1px solid rgba(255,255,255,0.05)', position: 'relative',
                                cursor: 'pointer'
                            }}>
                            {/* Card Content */}
                            <div style={{ padding: '24px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                            <span style={{ fontSize: '1.2rem' }}>{goal.type === 'saving' ? '💰' : '📋'}</span>
                                            <span style={{ fontSize: '0.7rem', fontWeight: '800', background: 'rgba(255,255,255,0.05)', padding: '4px 8px', borderRadius: '8px', color: '#888', textTransform: 'uppercase' }}>
                                                {goal.type === 'saving' ? 'BİRİKİM' : 'PLANLI HARCAMA'}
                                            </span>
                                            <span style={{ fontSize: '0.7rem', fontWeight: '800', color: health.color }}>
                                                ● {health.label}
                                            </span>
                                        </div>
                                        <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', color: goal.type === 'saving' ? '#4ade80' : '#60a5fa' }}>{goal.title}</h3>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <p style={{ fontSize: '1.2rem', fontWeight: '800' }}>%{Math.round(progress)}</p>
                                        <p style={{ fontSize: '0.75rem', color: '#666' }}>İlerleme</p>
                                    </div>
                                </div>

                                {/* Progress Bar */}
                                <div style={{ height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '5px', marginBottom: '16px', overflow: 'hidden' }}>
                                    <div style={{
                                        width: `${progress}%`, height: '100%',
                                        background: `linear-gradient(90deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                                        borderRadius: '5px', transition: 'width 1s cubic-bezier(0.34, 1.56, 0.64, 1)'
                                    }} />
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ fontSize: '0.85rem' }}>
                                        <span style={{ color: '#fff', fontWeight: '700' }}>{formatMoney(goal.currentAmount)}</span>
                                        <span style={{ color: '#666', margin: '0 4px' }}>/</span>
                                        <span style={{ color: '#888' }}>{formatMoney(goal.targetAmount)}</span>
                                    </div>
                                    <p style={{ fontSize: '0.8rem', color: config.theme.primaryColor, fontWeight: '600' }}>
                                        {formatMoney(goal.targetAmount - goal.currentAmount)} kaldı
                                    </p>
                                </div>

                                <p style={{ marginTop: '16px', fontSize: '0.85rem', color: '#bbb', fontStyle: 'italic' }}>
                                    "{getMotivationMessage(progress)}"
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Quick Add Button */}
            <button
                onClick={() => setIsAddModalOpen(true)}
                style={{
                    position: 'fixed', bottom: '32px', right: '32px',
                    width: '64px', height: '64px', borderRadius: '50%',
                    background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                    color: '#fff', border: 'none', fontSize: '32px',
                    boxShadow: `0 12px 28px -4px ${config.theme.primaryColor}80, inset 0 1px 0 rgba(255,255,255,0.3)`,
                    cursor: 'pointer', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
                }}
                onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
                +
            </button>

            <style jsx>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
};
