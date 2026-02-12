"use client";

import React, { useState, useMemo, useCallback } from 'react';
import { useNuvanceContext } from '../../core/context/ContextEngine';
import { useTransactions } from '../../core/hooks/useTransactions';
import { AddTransactionModal } from '../transaction/AddTransactionModal';
import { Transaction } from '../../core/types';
import { CATEGORY_LABELS } from '../../core/constants/categories';

export const StudentDashboard = () => {
    const { config, setContext } = useNuvanceContext();
    const { transactions, loading, refresh } = useTransactions();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'movements' | 'month' | 'period'>('movements');
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

    if (!config) return null;

    const formatMoney = useCallback((amount: number, currency: string = 'TRY') => {
        return new Intl.NumberFormat('tr-TR', {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    }, []);

    // --- Smart Stats Calculation ---
    const stats = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const dayOfMonth = now.getDate();
        const daysRemaining = daysInMonth - dayOfMonth + 1;

        // For weekly summary (Start of week - assume Monday)
        const monday = new Date(now);
        const day = now.getDay() || 7;
        monday.setHours(0, 0, 0, 0);
        monday.setDate(now.getDate() - day + 1);

        const initialStats = {
            monthIncome: 0,
            monthExpense: 0,
            totalIncome: 0,
            totalExpense: 0,
            todayExpense: 0,
            weekExpense: 0,
            weekCategoryMap: {} as Record<string, number>,
            daysRemaining,
            dayOfMonth,
            daysInMonth
        };

        return transactions.reduce((acc, t) => {
            const date = new Date(t.date);
            const isToday = date.toDateString() === now.toDateString();
            const isThisWeek = date >= monday;
            const isThisMonth = date.getMonth() === currentMonth && date.getFullYear() === currentYear;

            const cur = t.meta?.currency || 'TRY';
            if (cur !== 'TRY') return acc;

            if (isToday && t.type === 'expense') acc.todayExpense += t.amount;
            if (isThisWeek && t.type === 'expense') {
                acc.weekExpense += t.amount;
                acc.weekCategoryMap[t.categoryId] = (acc.weekCategoryMap[t.categoryId] || 0) + t.amount;
            }

            if (isThisMonth) {
                if (t.type === 'income') acc.monthIncome += t.amount;
                if (t.type === 'expense') acc.monthExpense += t.amount;
            }

            if (t.type === 'income') acc.totalIncome += t.amount;
            if (t.type === 'expense') acc.totalExpense += t.amount;

            return acc;
        }, initialStats);
    }, [transactions]);

    const remainingBalance = useMemo(() => stats.monthIncome - stats.monthExpense, [stats]);
    const dailyBudget = useMemo(() => remainingBalance > 0 ? (remainingBalance / stats.daysRemaining) : 0, [remainingBalance, stats.daysRemaining]);
    const avgSpendPerDay = useMemo(() => stats.dayOfMonth > 1 ? (stats.monthExpense / (stats.dayOfMonth - 1)) : stats.monthExpense, [stats.dayOfMonth, stats.monthExpense]);

    // Prediction: How much will be left at month end?
    const projectedEndBalance = useMemo(() => remainingBalance - (avgSpendPerDay * (stats.daysRemaining - 1)), [remainingBalance, avgSpendPerDay, stats.daysRemaining]);

    // Top Week Category
    const topWeekCategory = useMemo(() => Object.entries(stats.weekCategoryMap)
        .sort(([, a], [, b]) => b - a)[0]?.[0], [stats.weekCategoryMap]);

    // Status Indicator Logic
    const status = useMemo(() => {
        if (loading) return { color: '#666', label: '...', text: 'Hesaplanıyor...' };

        // Handle Neutral/Empty State
        if (stats.monthIncome === 0 && stats.monthExpense === 0) {
            return { color: '#8b5cf6', label: 'Hazır', text: "Henüz bir veri girmedin. Gelirlerini girerek bütçe planına başlayabilirsin!" };
        }

        if (projectedEndBalance > (stats.monthIncome * 0.15)) return { color: '#4ade80', label: 'Rahat', text: `Bu hızla devam edersen ayın sonuna kadar ${formatMoney(projectedEndBalance)} kalıyor.` };
        if (projectedEndBalance > 0) return { color: '#facc15', label: 'Dikkat', text: "Mevcut harcama hızın ay sonu için biraz riskli görünüyor." };
        return { color: '#f87171', label: 'Riskli', text: "Bu hızla gidersen ayın son haftası borçlanabilirsin." };
    }, [loading, stats.monthIncome, stats.monthExpense, projectedEndBalance, formatMoney]);

    // Smart Banner Logic (Student focus)
    const banner = useMemo(() => {
        if (loading || stats.monthIncome === 0) return null;

        const budgetUsedPercent = (stats.monthExpense / stats.monthIncome) * 100;
        const monthProgressPercent = (stats.dayOfMonth / stats.daysInMonth) * 100;

        if (budgetUsedPercent > monthProgressPercent + 15) {
            return { icon: '📉', text: "Bu hızla gidersen ayın son haftası zorlayabilir." };
        }
        if (monthProgressPercent > 50 && budgetUsedPercent > 70) {
            return { icon: '📅', text: `Ayın yarısı geçti, bütçenin %${Math.round(budgetUsedPercent)}'i harcandı.` };
        }
        if (dailyBudget > 0 && dailyBudget < 150) {
            return { icon: '🎯', text: `Günlük ${formatMoney(dailyBudget)} altında kalırsan ay rahat biter.` };
        }
        if (budgetUsedPercent < monthProgressPercent - 5) {
            return { icon: '🎉', text: "Harika gidiyorsun, bu hızla ay sonunda paran artar!" };
        }

        return { icon: '💡', text: `Ay sonuna ${stats.daysRemaining} gün kaldı. Stratejini bozma!` };
    }, [loading, stats, dailyBudget, formatMoney]);

    return (
        <div style={{ padding: '20px', paddingBottom: '100px', maxWidth: '600px', margin: '0 auto' }}>
            <AddTransactionModal
                isOpen={isAddModalOpen}
                onClose={() => { setIsAddModalOpen(false); setEditingTransaction(null); refresh(); }}
                editTransaction={editingTransaction}
            />

            {/* Smart Banner */}
            {banner && (
                <div style={{
                    background: 'rgba(255,255,255,0.05)',
                    padding: '16px', borderRadius: '20px',
                    marginBottom: '24px', fontSize: '0.95rem', color: '#eee',
                    display: 'flex', alignItems: 'center', gap: '12px',
                    border: '1px solid rgba(255,255,255,0.1)',
                    animation: 'fadeIn 0.5s ease-out'
                }}>
                    <span style={{ fontSize: '1.4rem' }}>{banner.icon}</span>
                    <p style={{ margin: 0, fontWeight: '500' }}>{banner.text}</p>
                </div>
            )}

            {/* Header */}
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        width: '40px', height: '40px', borderRadius: '14px',
                        background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '20px', fontWeight: 'bold', color: '#fff',
                        boxShadow: '0 4px 12px rgba(255, 0, 128, 0.3)'
                    }}>
                        🎓
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: 'bold', lineHeight: '1.2' }}>{config.label}</h1>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Rehber Modu</p>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                        background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: '12px',
                        display: 'flex', alignItems: 'center', gap: '6px'
                    }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: status.color }} />
                        <span style={{ fontSize: '0.8rem', fontWeight: '600', color: '#fff' }}>{status.label}</span>
                    </div>
                    <button
                        onClick={() => setContext(null as any)}
                        style={{
                            background: 'rgba(255,255,255,0.05)', border: 'none',
                            padding: '8px 16px', borderRadius: '16px',
                            color: '#fff', fontSize: '0.85rem', fontWeight: '500',
                            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                        }}
                    >
                        ⇄ Değiştir
                    </button>
                </div>
            </header>

            {/* Status Feedback Banner (Month End Indicator) */}
            <div style={{
                background: `${status.color}15`,
                padding: '12px 16px', borderRadius: '16px',
                marginBottom: '24px', border: `1px solid ${status.color}30`,
                display: 'flex', alignItems: 'center', gap: '10px'
            }}>
                <span style={{ fontSize: '1.2rem' }}>{status.color === '#4ade80' ? '🟢' : status.color === '#facc15' ? '🟡' : '🔴'}</span>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#fff', fontWeight: '500' }}>{status.text}</p>
            </div>

            {/* Main Metric Focus: Remaining Balance for the Month */}
            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '8px', fontSize: '0.95rem', fontWeight: '500' }}>Bu Ay Kalan Bakiye</p>
                <h2 style={{ fontSize: '3.5rem', fontWeight: '900', letterSpacing: '-2px', color: '#fff', margin: '0 0 4px 0' }}>
                    {loading ? '...' : formatMoney(remainingBalance)}
                </h2>
                <p style={{ color: '#ffb8d9', fontSize: '0.9rem', fontWeight: '600' }}>Ay sonuna kadar</p>
            </div>

            {/* Quick Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '24px' }}>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
                    <p style={{ color: '#888', fontSize: '0.75rem', marginBottom: '4px' }}>Bugün</p>
                    <p style={{ fontSize: '0.95rem', fontWeight: 'bold', color: '#fff' }}>{formatMoney(stats.todayExpense)}</p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
                    <p style={{ color: '#888', fontSize: '0.75rem', marginBottom: '4px' }}>Günlük Limit</p>
                    <p style={{ fontSize: '0.95rem', fontWeight: 'bold', color: '#fff' }}>{formatMoney(dailyBudget)}</p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.05)', textAlign: 'center' }}>
                    <p style={{ color: '#888', fontSize: '0.75rem', marginBottom: '4px' }}>Ay Sonuna</p>
                    <p style={{ fontSize: '0.95rem', fontWeight: 'bold', color: '#fff' }}>{stats.daysRemaining} Gün</p>
                </div>
            </div>

            {/* Weekly Mini Summary Card */}
            <div style={{
                background: 'rgba(255,255,255,0.04)',
                padding: '20px', borderRadius: '24px',
                marginBottom: '32px', border: '1px solid rgba(255,255,255,0.05)',
                position: 'relative', overflow: 'hidden'
            }}>
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <h4 style={{ margin: '0 0 4px 0', fontSize: '0.9rem', color: '#888', fontWeight: '600' }}>Haftalık Mikro Özet</h4>
                    <p style={{ margin: 0, fontSize: '1.1rem', color: '#fff', fontWeight: '500' }}>
                        Bu hafta <span style={{ fontWeight: '800' }}>{formatMoney(stats.weekExpense)}</span> harcadın.
                        {topWeekCategory && (
                            <> En çok: <span style={{ color: '#ff0080', fontWeight: '700' }}>{CATEGORY_LABELS[topWeekCategory] || topWeekCategory}</span>.</>
                        )}
                    </p>
                </div>
                {/* Decorative glow */}
                <div style={{ position: 'absolute', top: '-50%', right: '-10%', width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(255,0,128,0.1) 0%, transparent 70%)', filter: 'blur(20px)' }} />
            </div>

            {/* Tab Navigation */}
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', padding: '6px', borderRadius: '18px', marginBottom: '24px' }}>
                {(['movements', 'month', 'period'] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        style={{
                            flex: 1, padding: '12px', borderRadius: '14px', border: 'none',
                            background: activeTab === tab ? '#2c2c2e' : 'transparent',
                            color: activeTab === tab ? '#fff' : '#888',
                            fontWeight: activeTab === tab ? '600' : '500',
                            fontSize: '0.9rem',
                            cursor: 'pointer', transition: 'all 0.2s'
                        }}
                    >
                        {tab === 'movements' ? 'Harcamalar' : tab === 'month' ? 'Ay Özeti' : 'Dönem Özeti'}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div style={{ minHeight: '300px' }}>
                {activeTab === 'movements' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.3s' }}>
                        {loading ? <p style={{ textAlign: 'center', color: '#666' }}>Yükleniyor...</p> :
                            transactions.length === 0 ? <p style={{ textAlign: 'center', color: '#666' }}>Henüz hareket yok.</p> :
                                [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(t => {
                                    const catLabel = CATEGORY_LABELS[t.categoryId] || 'Diğer';
                                    const catIcon =
                                        t.categoryId === 'food' ? '🍔' :
                                            t.categoryId === 'canteen' ? '🥪' :
                                                t.categoryId === 'transport' ? '🚌' :
                                                    t.categoryId === 'entertainment' ? '🎮' :
                                                        t.categoryId === 'education' ? '📚' :
                                                            t.categoryId === 'allowance' ? '💸' :
                                                                t.categoryId === 'scholarship' ? '🎓' :
                                                                    t.categoryId === 'kyk' ? '🏛️' :
                                                                        t.categoryId === 'parttime' ? '☕' : '🔹';

                                    return (
                                        <div
                                            key={t.id}
                                            onClick={() => { setEditingTransaction(t); setIsAddModalOpen(true); }}
                                            style={{
                                                background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '20px',
                                                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                cursor: 'pointer', border: '1px solid rgba(255,255,255,0.02)'
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                                <div style={{
                                                    width: 48, height: 48, borderRadius: 16, background: 'rgba(255,255,255,0.05)',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem'
                                                }}>
                                                    {catIcon}
                                                </div>
                                                <div>
                                                    <p style={{ fontWeight: '600', fontSize: '1rem', color: '#fff' }}>{t.description || catLabel}</p>
                                                    <p style={{ fontSize: '0.85rem', color: '#666' }}>
                                                        {catLabel} • {new Date(t.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                                                    </p>
                                                </div>
                                            </div>
                                            <span style={{
                                                fontWeight: 'bold',
                                                fontSize: '1.1rem',
                                                color: t.type === 'income' ? '#4ade80' : '#f87171'
                                            }}>
                                                {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount, t.meta?.currency || 'TRY')}
                                            </span>
                                        </div>
                                    );
                                })}
                    </div>
                )}

                {activeTab === 'month' && (
                    <div style={{ animation: 'fadeIn 0.3s' }}>
                        <div style={{ background: '#1c1c1e', padding: '24px', borderRadius: '28px', border: '1px solid rgba(255,255,255,0.05)' }}>
                            <h3 style={{ marginBottom: '24px', fontSize: '1.2rem', fontWeight: 'bold' }}>Öğrenci Ay Özeti</h3>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ color: '#888' }}>Bu ay toplam gelir</span>
                                    <span style={{ color: '#4ade80', fontWeight: 'bold', fontSize: '1.1rem' }}>+{formatMoney(stats.monthIncome)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ color: '#888' }}>Bu ay toplam gider</span>
                                    <span style={{ color: '#f87171', fontWeight: 'bold', fontSize: '1.1rem' }}>-{formatMoney(stats.monthExpense)}</span>
                                </div>
                                <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)' }} />
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontWeight: '600' }}>Kalan bakiye</span>
                                    <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: remainingBalance >= 0 ? '#4ade80' : '#f87171' }}>
                                        {formatMoney(remainingBalance)}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ color: '#888' }}>Günlük harcama ortalaman</span>
                                    <span style={{ color: '#fff', fontWeight: '600' }}>{formatMoney(avgSpendPerDay)}</span>
                                </div>
                            </div>

                            <p style={{ marginTop: '32px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '16px', fontSize: '0.9rem', color: '#aaa', lineHeight: '1.5', textAlign: 'center' }}>
                                Bu ay <span style={{ color: '#fff' }}>{formatMoney(stats.monthIncome)}</span> gelir aldın, <span style={{ color: '#fff' }}>{formatMoney(stats.monthExpense)}</span> harcadın.
                            </p>
                        </div>
                    </div>
                )}

                {activeTab === 'period' && (
                    <div style={{ animation: 'fadeIn 0.3s' }}>
                        <div style={{ background: '#1c1c1e', padding: '24px', borderRadius: '28px', border: '1px solid rgba(255,255,255,0.05)' }}>
                            <h3 style={{ marginBottom: '24px', fontSize: '1.2rem', fontWeight: 'bold' }}>Dönem Özeti</h3>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ color: '#888' }}>Toplam harçlık + burs</span>
                                    <span style={{ color: '#4ade80', fontWeight: 'bold' }}>{formatMoney(stats.totalIncome)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ color: '#888' }}>Toplam harcama</span>
                                    <span style={{ color: '#f87171', fontWeight: 'bold' }}>{formatMoney(stats.totalExpense)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Quick Add FAB */}
            <button
                onClick={() => setIsAddModalOpen(true)}
                style={{
                    position: 'fixed', bottom: '32px', right: '32px',
                    width: '64px', height: '64px', borderRadius: '22px',
                    background: `linear-gradient(135deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
                    color: '#fff', border: 'none',
                    fontSize: '32px',
                    boxShadow: `0 12px 28px -4px rgba(255, 0, 128, 0.4)`,
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 100, transition: 'all 0.3s'
                }}
            >
                +
            </button>

            <style jsx>{`
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </div>
    );
};
